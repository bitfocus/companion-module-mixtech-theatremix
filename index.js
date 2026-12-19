const { InstanceBase, Regex, runEntrypoint, InstanceStatus } = require('@companion-module/base')
const UpdateActions = require('./actions')
const UpdateFeedbacks = require('./feedbacks')
const UpdateVariableDefinitions = require('./variables')
const UpdatePresets = require('./presets')
const OSC = require('osc')

class TheatreMixInstance extends InstanceBase {
	constructor(internal) {
		super(internal)

		this.osc = new OSC.UDPPort({})
		this.keypadJumpCue = ''
		this.keypadMode = 'cue'
		this.recordOffsets = false
		this.lastOSCRxTime = 0
		this.subscriptionExpiry = 0
		this.subscribeTimer = undefined
		this.reconnectTimer = undefined
		this.connectivityTimer = undefined
		this.spareBackup = ''
		this.statusMonitor = {}
		this.statusBackup = {}
		this.statusLabel = {}
		this.statusAssign = {}
		this.statusDCALabel = {}
		this.dcaList = []
		this.selectedDCA = 0;

		this.dcaLabelRegEx = /\/dca\/(\d+)\/label/
		this.chanLabelRegEx = /\/channel\/(A?\d+)\/label/
		this.chanBackupRegEx = /\/channel\/(A?\d+)\/backup/
		this.chanMonitorRegEx = /\/channel\/(A?\d+)\/monitor/
		this.chanAssignRegEx = /\/channel\/(A?\d+)\/dca/

		this.subscribeMonitor = false;
		this.subscribeAssigns = false;
	}

	async init(config) {
		this.config = config

		this.updateStatus(InstanceStatus.Connecting)

		this.updateActions() // export actions
		this.updateFeedbacks() // export feedbacks
		this.updateVariableDefinitions() // export variable definitions
		this.updatePresets() // export presets

		this.reconnectTimer = setInterval(() => {
			this.setupOscSocket()
		}, 2000)

		// briefly delay initial connect to allow feedbacks to set subscribeMonitor/subscribeAssign
		setTimeout(() => {
			this.setupOscSocket()
		}, 200)
	}

	// When module gets deleted
	async destroy() {
		this.log('debug', 'destroy')

		if (this.subscribeTimer) {
			clearInterval(this.subscribeTimer)
			this.subscribeTimer = undefined
		}

		if (this.reconnectTimer) {
			clearInterval(this.reconnectTimer)
			this.reconnectTimer = undefined
		}

		if (this.connectivityTimer) {
			clearInterval(this.connectivityTimer)
			this.connectivityTimer = undefined
		}

		if (this.osc) {
			try {
				this.osc.close()
			} catch (e) {
				// Ignore
			}
		}
	}

	async configUpdated(config) {
		this.config = config

		if (!this.reconnectTimer) {
			this.reconnectTimer = setInterval(() => {
				this.setupOscSocket()
			}, 2000)
		}

		this.setupOscSocket()
	}

	// Return config fields for web config
	getConfigFields() {
		return [
			{
				type: 'static-text',
				id: 'info',
				width: 12,
				label: 'Information',
				value: 'Controls https://theatremix.com/',
			},
			{
				type: 'textinput',
				id: 'host',
				label: 'Target IP',
				width: 8,
				regex: Regex.IP,
				default: '127.0.0.1',
			},
		]
	}

	updateActions() {
		UpdateActions(this)
	}

	updateFeedbacks() {
		UpdateFeedbacks(this)
	}

	updateVariableDefinitions() {
		UpdateVariableDefinitions(this)
	}

	updatePresets() {
		UpdatePresets(this)
	}

	setupOscSocket() {
		this.updateStatus(InstanceStatus.Connecting)

		if (this.subscribeTimer) {
			clearInterval(this.subscribeTimer)
			this.subscribeTimer = undefined
		}

		if (this.connectivityTimer) {
			clearInterval(this.connectivityTimer)
			this.connectivityTimer = undefined
		}

		if (this.osc) {
			try {
				this.osc.close()
			} catch (e) {
				// Ignore
			}
		}

		this.osc = new OSC.UDPPort({
			localAddress: '0.0.0.0',
			localPort: 0,
			broadcast: true,
			metadata: true,
			remoteAddress: this.config.host,
			remotePort: 32000,
		})

		this.osc.on('ready', () => {
			this.sendSubscribe()
		})

		this.osc.on('error', () => {})

		this.osc.on('close', () => {
			if (this.subscribeTimer !== undefined) {
				clearInterval(this.subscribeTimer)
				this.subscribeTimer = undefined
			}
		})

		this.osc.on('message', (message) => {
			//console.log('debug', message)

			this.lastOSCRxTime = Date.now()

			if (message.address == '/subscribeok') {
				if (message.args.length > 0 && message.args[0].type == 'i') {
					// set up timers if this is the first successful subscription
					this.subscriptionExpiry = message.args[0].value

					// renewals must be at half the returned expiry value
					if (!this.subscribeTimer) {
						this.subscribeTimer = setInterval(() => {
							this.sendSubscribe()
						}, (this.subscriptionExpiry * 1000) / 2)

						this.updateStatus(InstanceStatus.Ok)
					}

					if (this.reconnectTimer) {
						clearInterval(this.reconnectTimer)
						this.reconnectTimer = undefined
					}

					if (!this.connectivityTimer) {
						this.connectivityTimer = setInterval(() => {
							this.connectivityCheck()
						}, 2000)
					}
				}
				this.log('debug', 'subscribe success!')
			} else if (message.address == '/subscribefail') {
				this.updateStatus(InstanceStatus.Connecting)
				this.log('debug', 'subscription failure')

				if (this.subscribeTimer) {
					clearInterval(this.subscribeTimer)
					this.subscribeTimer = undefined
				}

				if (this.connectivityTimer) {
					clearInterval(this.connectivityTimer)
					this.connectivityTimer = undefined
				}

				if (this.osc) {
					try {
						this.osc.close()
					} catch (e) {
						// Ignore
					}
				}

				this.updateStatus(InstanceStatus.Connecting)

				if (!this.reconnectTimer) {
					this.reconnectTimer = setInterval(() => {
						this.setupOscSocket()
					}, 2000)
				}
			} else if (message.address == '/cuefired') {
				if (message.args.length > 0 && message.args[0].type == 's') {
					this.setVariableValues({
						current_cue: message.args[0].value,
					})

					if (message.args.length > 1 && message.args[1].type == 's') {
						this.setVariableValues({
							current_cue_text: message.args[1].value,
						})
					}
				}
			} else if (message.address == '/nextcue') {
				if (message.args.length > 0 && message.args.length > 1 && message.args[0].type == 's' && message.args[1].type == 's') {
					this.setVariableValues({
						next_cue: message.args[0].value,
						next_cue_text: message.args[1].value,
					})
				} else if (message.args.length == 0) {
					this.setVariableValues({
						next_cue: '',
						next_cue_text: '',
					})
				}
			} else if (message.address == '/recordoffsets') {
				if (message.args.length > 0 && message.args[0].type == 's') {
					this.recordOffsets = message.args[0].value == 'on'
					this.checkFeedbacks('record_offsets')
				}
			} else if (message.address == '/dcas') {
				this.dcaList = []
				var oldSelected = this.selectedDCA;
				this.selectedDCA = 0;

				if (message.args.length > 0) {
					for (let arg of message.args) {
						if (arg.type == 'i') {
							this.dcaList.push(arg.value)
							if (oldSelected == arg.value)
								this.selectedDCA = arg.value;
						}
					}
				}

				if (this.selectedDCA > 0) {
					if (this.selectedDCA in this.statusDCALabel) {
						this.setVariableValues({
							selected_dca_label: "DCA " + dca + "\n" + this.statusDCALabel[dca],
						})
					} else {
						this.setVariableValues({
							selected_dca_label: "DCA " + dca,
						})
					}
				} else {
					this.setVariableValues({
						selected_dca_label: "OFF",
					})
				}

				this.checkFeedbacks('dca_assigned_ch', 'other_dca_assigned_ch', 'no_dca_assigned_ch', 'dca_selected')
			} else if (this.dcaLabelRegEx.test(message.address)) {
				var match = this.dcaLabelRegEx.exec(message.address)
				var dca = parseInt(match[1]);
				var label = "";

				if (message.args.length > 0 && message.args[0].type == 's')
					label = message.args[0].value;

				if (!isNaN(dca) && dca >= 1 && dca <= 12) {
					this.statusDCALabel[dca] = label

					var newVals = {}
					newVals["status_dca" + dca + "_label"] = "DCA " + dca + "\n" + label
					if (dca == this.selectedDCA)
						newVals["selected_dca_label"] = "DCA " + dca + "\n" + label
					this.setVariableValues(newVals)
				}
			} else if (this.chanLabelRegEx.test(message.address)) {
				var match = this.chanLabelRegEx.exec(message.address)
				var chan = match[1];
				var label = "";

				if (message.args.length > 0 && message.args[0].type == 's')
					label = message.args[0].value;

				this.statusLabel[chan] = label

				var newVals = {}
				newVals["status_ch" + chan + "_label"] = chan + "\n" + label
				if (chan == this.spareBackup) {
					newVals["status_spare_label"] = chan + "\n" + label
					newVals["status_spare_ch"] = chan
				}
				this.setVariableValues(newVals)
			} else if (this.chanBackupRegEx.test(message.address)) {
				var match = this.chanBackupRegEx.exec(message.address)
				var chan = match[1];
				var backup = "";

				if (message.args.length > 0 && message.args[0].type == 's')
					backup = message.args[0].value;

				if (backup.length > 0) {
					this.statusBackup[chan] = backup
				} else {
					if (chan in this.statusBackup)
						delete this.statusBackup[chan];
				}

				this.checkFeedbacks('channel_active', 'channel_standby')
			} else if (this.chanMonitorRegEx.test(message.address)) {
				var match = this.chanMonitorRegEx.exec(message.address)
				var chan = match[1];
				var monitor = "";

				if (message.args.length > 0 && message.args[0].type == 's')
					monitor = message.args[0].value;

				if (monitor.length > 0) {
					this.statusMonitor[chan] = monitor
				} else {
					if (chan in this.statusMonitor)
						delete this.statusMonitor[chan];
				}

				this.checkFeedbacks('channel_quiet', 'channel_clip')
			} else if (this.chanAssignRegEx.test(message.address)) {
				var match = this.chanAssignRegEx.exec(message.address)
				var chan = match[1];
				var dca = 0;

				if (message.args.length > 0 && message.args[0].type == 'i')
					dca = message.args[0].value;

				// use dca = 0 for OFF
				this.statusAssign[chan] = dca

				this.checkFeedbacks('dca_assigned_ch', 'other_dca_assigned_ch', 'no_dca_assigned_ch', 'dca_selected')
			} else if (message.address == '/spareallocated') {
				if (message.args.length > 0 && message.args[0].type == 's') {
					this.spareBackup = message.args[0].value

					if (this.spareBackup in this.statusLabel) {
						this.setVariableValues({
							status_spare_label: this.spareBackup + "\n" + this.statusLabel[this.spareBackup],
							status_spare_ch: this.spareBackup,
						})
					} else {
						this.setVariableValues({
							status_spare_label: this.spareBackup,
							status_spare_ch: this.spareBackup,
						})
					}
				} else {
					this.spareBackup = ''
					this.setVariableValues({
						status_spare_label: "Spare\nUnallocated",
						status_spare_ch: '',
					})
				}

				this.checkFeedbacks('channel_active', 'channel_standby', 'channel_quiet', 'channel_clip', 'spare_allocated_ch')
			}
		})

		this.osc.open()
	}

	sendSubscribe() {
		var args = []
		if (this.subscribeMonitor)
			args.push({ type: 's', value: 'monitor' })
		if (this.subscribeAssigns)
			args.push({ type: 's', value: 'dcaassigns' })
		
		try {
			this.osc.send({ address: '/subscribe', args: args })
			this.log('debug', 'sent subscription request')
		} catch (e) {
			// nothing
		}
	}

	connectivityCheck() {
		if (!this.osc) return

		if (this.lastOSCRxTime == 0) return

		if (this.reconnectTimer) return

		if (Date.now() - this.lastOSCRxTime > 5000) {
			// lost session
			this.log('debug', 'session timeout')

			if (this.subscribeTimer) {
				clearInterval(this.subscribeTimer)
				this.subscribeTimer = undefined
			}

			if (this.osc) {
				try {
					this.osc.close()
				} catch (e) {
					// Ignore
				}
			}

			this.updateStatus(InstanceStatus.Connecting)

			this.reconnectTimer = setInterval(() => {
				this.setupOscSocket()
			}, 2000)

			this.setupOscSocket()

			return
		}

		// periodically generate some OSC traffic to verify session is still alive
		try {
			this.osc.send({ address: '/thump', args: [] })
		} catch (e) {
			// nothing
		}
	}
}

runEntrypoint(TheatreMixInstance, [])
