<script lang="ts" setup>
interface propsInterface {
  inputType?: string
  inputmode?: any
  value: string
  separator?: string
  focus?: boolean
  conditionalClass?: string
  shouldAutoFocus?: boolean
  isLastChild?: boolean
  placeholder?: string
  isDisabled?: boolean
  inputClasses?: string
}
const props = withDefaults(defineProps<propsInterface>(), {
  inputType: 'text',
  inputmode: 'text',
})
const emits = defineEmits(['onChange', 'onKeydown', 'onPaste', 'onFocus', 'onBlur', 'update:modelValue'])
const model = ref(props.value || '') as any
const input = ref(null) as any
const handleOnChange = () => {
  model.value = model.value.toString()
  if (model.value.length > 1)
    model.value = model.value.slice(0, 1)

  return emits('onChange', model.value)
}
const isCodeLetter = (charCode: number) => charCode >= 65 && charCode <= 90
const isCodeNumeric = (charCode: number) =>
  (charCode >= 48 && charCode <= 57) || (charCode >= 96 && charCode <= 105)
// numeric keys and numpad keys
const handleOnKeyDown = (event: KeyboardEvent) => {
  if (props.isDisabled)
    event.preventDefault()

  // Only allow characters 0-9, DEL, Backspace, Enter, Right and Left Arrows, and Pasting
  const keyEvent = event || window.event
  const charCode = keyEvent.which ? keyEvent.which : keyEvent.keyCode
  if (
    isCodeNumeric(charCode)
        || (props.inputType === 'letter-numeric' && isCodeLetter(charCode))
        || [8, 9, 13, 37, 39, 46, 86].includes(charCode)
  )
    emits('onKeydown', event)

  else
    keyEvent.preventDefault()
}
const handleOnPaste = (event: ClipboardEvent) => emits('onPaste', event)
const handleOnFocus = () => {
  input.value.select()
  return emits('onFocus')
}
const handleOnBlur = () => emits('onBlur')

watch(
  () => props.value,
  (newValue, oldValue) => {
    if (newValue !== oldValue)
      model.value = newValue as string | number
  },
)
watch(
  () => props.focus,
  (newFocusValue, oldFocusValue) => {
    // Check if focusedInput changed
    // Prevent calling function if input already in focus
    if (oldFocusValue !== newFocusValue && input.value && props.focus) {
      input.value.focus()
      input.value.select()
    }
  },
)

onMounted(() => {
  if (input.value && props.focus && props.shouldAutoFocus) {
    input.value.focus()
    input.value.select()
  }
})
</script>

<template>
  <div class="d-flex align-items-center">
    <input
      ref="input"
      v-model="model"
      data-test="single-input"
      type="text"
      :inputmode="props.inputmode"
      :placeholder="props.placeholder"
      :disabled="props.isDisabled"
      min="0"
      max="9"
      maxlength="1"
      pattern="[0-9]"
      class="s-otp-input"
      :class="[inputClasses, conditionalClass, { 'is-complete': model }]"
      @input="handleOnChange"
      @keydown="handleOnKeyDown"
      @paste="handleOnPaste"
      @focus="handleOnFocus"
      @blur="handleOnBlur"
    >
    <span v-if="!isLastChild && separator">
      <span v-html="separator" />
    </span>
  </div>
</template>
