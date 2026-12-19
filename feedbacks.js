const { combineRgb } = require('@companion-module/base')
const Icons = require('./icons')

module.exports = async function (self) {
	var feedbacks = {}
	feedbacks['keypad_cue_entry'] = {
		type: 'boolean',
		name: 'Keypad cue entry',
		description: 'Update jump button background with keypad input',
		defaultStyle: {
			bgcolor: combineRgb(204, 102, 0),
		},
		callback: (feedback) => {
			if (self.keypadJumpCue != '' && self.keypadMode == 'cue') {
				return true
			} else {
				return false
			}
		},
	}

	feedbacks['keypad_spare_entry'] = {
		type: 'boolean',
		name: 'Keypad spare entry',
		description: 'Update allocate spare button background with keypad input',
		defaultStyle: {
			bgcolor: combineRgb(0, 0, 85),
		},
		callback: (feedback) => {
			if (self.keypadMode == 'spare') {
				return true
			} else {
				return false
			}
		},
	}

	feedbacks['record_offsets'] = {
		type: 'boolean',
		name: 'Record offsets state',
		description: 'Update record offsets button background when active',
		defaultStyle: {
			bgcolor: combineRgb(170, 0, 0),
		},
		callback: (feedback) => {
			return self.recordOffsets
		},
	}

	feedbacks['dca_assigned_ch'] = {
		type: 'boolean',
		name: 'Selected DCA assignment state of channel',
		description: 'Update channel button background when assigned to selected DCA',
		defaultStyle: {
			bgcolor: combineRgb(120, 90, 0),
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		}],
		callback: (feedback) => {
			self.subscribeAssigns = true

			if (self.selectedDCA != 0 && feedback.options.channel in self.statusAssign) {
				return (self.statusAssign[feedback.options.channel] == self.selectedDCA)
			} else {
				return false;
			}
		},
	}

	feedbacks['other_dca_assigned_ch'] = {
		type: 'boolean',
		name: 'Other DCA assignment state of channel',
		description: 'Update channel button foreground when assigned to non-selected DCA',
		defaultStyle: {
			color: combineRgb(64, 64, 64),
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		}],
		callback: (feedback) => {
			self.subscribeAssigns = true

			if (feedback.options.channel in self.statusAssign) {
				return (self.statusAssign[feedback.options.channel] != self.selectedDCA && self.statusAssign[feedback.options.channel] != 0)
			} else {
				return false;
			}
		},
	}

	feedbacks['no_dca_assigned_ch'] = {
		type: 'boolean',
		name: 'No DCA assignment state of channel',
		description: 'Update channel button background when assigned to no DCA',
		defaultStyle: {
			bgcolor: combineRgb(30, 30, 30),
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		}],
		callback: (feedback) => {
			self.subscribeAssigns = true

			if (self.selectedDCA == 0 && feedback.options.channel in self.statusAssign) {
				return (self.statusAssign[feedback.options.channel] == self.selectedDCA)
			} else {
				return false;
			}
		},
	}

	feedbacks['spare_allocated_ch'] = {
		type: 'boolean',
		name: 'Channel allocated to spare backup',
		description: 'Add icon when channel is allocated to the spare backup',
		defaultStyle: {
			png64: Icons.ICON_SPARE_ALLOCATED,
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		}],
		callback: (feedback) => {
			return (feedback.options.channel == self.spareBackup);
		},
	}

	feedbacks['dca_selected'] = {
		type: 'boolean',
		name: 'DCA selected',
		description: 'Update DCA button background when selected',
		defaultStyle: {
			bgcolor: combineRgb(96, 0, 39),
		},
		options: [{
			type: 'number',
			label: 'DCA',
			id: 'dca',
			min: 1,
			max: 12,
			required: true,
			default: 1,
		}],
		callback: (feedback) => {
			return (feedback.options.dca == self.selectedDCA)
		},
	}

	feedbacks['channel_quiet'] = {
		type: 'boolean',
		name: 'Monitored channel is quiet',
		description: 'Update channel button background when silence is detected',
		defaultStyle: {
			bgcolor: combineRgb(0, 0, 85),
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		},
		{
			type: 'checkbox',
			label: 'Allocated spare',
			id: 'spare',
			default: false,
		}],
		callback: (feedback) => {
			self.subscribeMonitor = true

			var ch = (feedback.options.spare ? self.spareBackup : feedback.options.channel)
			if (ch in self.statusMonitor) {
				return (self.statusMonitor[ch] == "quiet")
			} else {
				return false;
			}
		},
	}

	feedbacks['channel_clip'] = {
		type: 'boolean',
		name: 'Monitored channel is clipping',
		description: 'Update channel button background when clipping is detected',
		defaultStyle: {
			bgcolor: combineRgb(170, 0, 0),
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		},
		{
			type: 'checkbox',
			label: 'Allocated spare',
			id: 'spare',
			default: false,
		}],
		callback: (feedback) => {
			self.subscribeMonitor = true

			var ch = (feedback.options.spare ? self.spareBackup : feedback.options.channel)
			if (ch in self.statusMonitor) {
				return (self.statusMonitor[ch] == "clip")
			} else {
				return false;
			}
		},
	}

	feedbacks['channel_active'] = {
		type: 'boolean',
		name: 'Active state of channel',
		description: 'Update channel button foreground when active in a primary/backup configuration',
		defaultStyle: {
			color: combineRgb(0, 255, 0),
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		},
		{
			type: 'checkbox',
			label: 'Allocated spare',
			id: 'spare',
			default: false,
		}],
		callback: (feedback) => {
			var ch = (feedback.options.spare ? self.spareBackup : feedback.options.channel)
			if (ch in self.statusBackup) {
				return (self.statusBackup[ch] == 'active')
			} else {
				return false;
			}
		},
	}

	feedbacks['channel_standby'] = {
		type: 'boolean',
		name: 'Standby state of channel',
		description: 'Update channel button foreground when standby in a primary/backup configuration',
		defaultStyle: {
			color: combineRgb(64, 64, 64),
		},
		options: [{
			type: 'number',
			label: 'Channel',
			id: 'channel',
			min: 1,
			max: 500,
			required: true,
			default: 1,
		},
		{
			type: 'checkbox',
			label: 'Allocated spare',
			id: 'spare',
			default: false,
		}],
		callback: (feedback) => {
			var ch = (feedback.options.spare ? self.spareBackup : feedback.options.channel)
			if (ch in self.statusBackup) {
				return (self.statusBackup[ch] == 'backup')
			} else {
				return false;
			}
		},
	}

	self.setFeedbackDefinitions(feedbacks)
	/*{
		keypad_cue_entry: {
			type: 'boolean',
			name: 'Keypad cue entry',
			description: 'Update jump button background with keypad input',
			defaultStyle: {
				bgcolor: combineRgb(204, 102, 0),
			},
			callback: (feedback) => {
				if (self.keypadJumpCue != '' && self.keypadMode == 'cue') {
					return true
				} else {
					return false
				}
			},
		},
		keypad_spare_entry: {
			type: 'boolean',
			name: 'Keypad spare entry',
			description: 'Update allocate spare button background with keypad input',
			defaultStyle: {
				bgcolor: combineRgb(0, 0, 85),
			},
			callback: (feedback) => {
				if (self.keypadMode == 'spare') {
					return true
				} else {
					return false
				}
			},
		},
		record_offsets: {
			type: 'boolean',
			name: 'Record offsets state',
			description: 'Update record offsets button background when active',
			defaultStyle: {
				bgcolor: combineRgb(170, 0, 0),
			},
			callback: (feedback) => {
				return self.recordOffsets
			},
		},
	})*/
}
