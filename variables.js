module.exports = async function (self) {
	var variables = [], values = {}

	for (i = 1; i <= 128; i++) {
		variables.push({ variableId: 'status_ch' + i + '_label', name: 'Channel ' + i + ' label' })
		values['status_ch' + i + '_label'] = '' + i
	}

	for (i = 1; i <= 8; i++) {
		variables.push({ variableId: 'status_chA' + i + '_label', name: 'Aux ' + i + ' label' })
		values['status_chA' + i + '_label'] = 'A' + i
	}

	for (i = 1; i <= 12; i++) {
		variables.push({ variableId: 'status_dca' + i + '_label', name: 'DCA ' + i + ' label' })
		values['status_dca' + i + '_label'] = 'DCA ' + i
	}

	variables.push({ variableId: 'status_spare_label', name: 'Allocated spare channel label' })
	values['status_spare_label'] = 'Spare\nUnallocated'
	variables.push({ variableId: 'status_spare_ch', name: 'Allocated spare channel' })
	values['status_spare_ch'] = ''

	variables.push({ variableId: 'selected_dca_label', name: 'Selected DCA label' })
	values['selected_dca_label'] = 'OFF'
	
	variables.push({ variableId: 'keypad_jump_entry', name: 'Keypad jump cue entry' })
	values['keypad_jump_entry'] = ''
	variables.push({ variableId: 'keypad_spare_entry', name: 'Keypad allocate spare entry' })
	values['keypad_spare_entry'] = ''
	variables.push({ variableId: 'current_cue', name: 'Last fired cue number' })
	values['current_cue'] = ''
	variables.push({ variableId: 'current_cue_text', name: 'Last fired cue text' })
	values['current_cue_text'] = ''
	variables.push({ variableId: 'next_cue', name: 'Next cue number' })
	values['next_cue'] = ''
	variables.push({ variableId: 'next_cue_text', name: 'Next cue text' })
	values['next_cue_text'] = ''

	self.setVariableDefinitions(variables)
	self.setVariableValues(values)
}
