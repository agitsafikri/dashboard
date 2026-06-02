<script lang="ts" setup>
const props = withDefaults(defineProps<propsInterface>(), {
  inputType: 'text',
  inputmode: 'text',
  numInputs: 6,
  separator: '-',
  conditionalClass: [],
  shouldAutoFocus: false,
  isDisabled: false,
})
const emits = defineEmits(['on-change', 'on-keydown', 'on-paste', 'on-focus', 'on-blur', 'update:modelValue', 'onComplete'])
const BACKSPACE = 8
const LEFT_ARROW = 37
const RIGHT_ARROW = 39
const DELETE = 46
interface propsInterface {
  numInputs?: number
  inputType?: string
  inputmode?: string
  modelValue: string
  separator?: string
  focus?: boolean
  conditionalClass?: any
  shouldAutoFocus?: boolean
  isLastChild?: boolean
  placeholder?: string
  isDisabled?: boolean
  inputClasses?: string
}
const activeInput: any = ref<number>()
const otp = ref<[]>([])
const oldOtp = ref<[]>([])

const handleOnFocus = (index: number) => {
  activeInput.value = index
}
const handleOnBlur = () => {
  activeInput.value = -1
}
// Helper to return OTP from input
const checkFilledAllInputs = () => {
  if (otp.value.join('').length === props.numInputs)
    return emits('onComplete', otp.value.join(''))

  return 'Wait until the user enters the required number of characters'
}
// Focus on input by index
const focusInput = (input: number) => {
  activeInput.value = Math.max(Math.min(props.numInputs - 1, input), 0)
}
// Focus on next input
const focusNextInput = () => {
  focusInput(activeInput.value + 1)
}
// Focus on previous input
const focusPrevInput = () => {
  focusInput(activeInput.value - 1)
}
// Change OTP value at focused input
const changeCodeAtFocus = (value: number | string) => {
  oldOtp.value = Object.assign([], otp.value)
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  otp.value[activeInput.value] = value
  if (oldOtp.value.join('') !== otp.value.join('')) {
    emits('update:modelValue', otp.value.join(''))
    checkFilledAllInputs()
  }
}
// Handle pasted OTP
const handleOnPaste = (event: any) => {
  event.preventDefault()
  const pastedData = event.clipboardData
    .getData('text/plain')
    .slice(0, props.numInputs - activeInput.value)
    .split('')
  if (props.inputType === 'number' && !pastedData.join('').match(/^\d+$/))
    return 'Invalid pasted data'

  if (props.inputType === 'letter-numeric' && !pastedData.join('').match(/^\w+$/))
    return 'Invalid pasted data'

  // Paste data from focused input onwards
  const currentCharsInOtp = otp.value.slice(0, activeInput.value)
  const combinedWithPastedData = currentCharsInOtp.concat(pastedData)
  combinedWithPastedData
    .slice(0, props.numInputs)
    .forEach((value, i) => {
      otp.value[i] = value
    })
  focusInput(combinedWithPastedData.slice(0, props.numInputs).length)
  return checkFilledAllInputs()
}
const handleOnChange = (value: number) => {
  changeCodeAtFocus(value)
  focusNextInput()
}

// Handle cases of backspace, delete, left arrow, right arrow
const handleOnKeyDown = (event: KeyboardEvent) => {
  switch (event.keyCode) {
    case BACKSPACE:
      event.preventDefault()
      changeCodeAtFocus('')
      focusPrevInput()
      break
    case DELETE:
      event.preventDefault()
      changeCodeAtFocus('')
      break
    case LEFT_ARROW:
      event.preventDefault()
      focusPrevInput()
      break
    case RIGHT_ARROW:
      event.preventDefault()
      focusNextInput()
      break
    default:
      break
  }
}
</script>

<template>
  <div class="r-flex">
    <input
      autocomplete="off"
      name="hidden"
      type="text"
      style="display: none"
    >
    <SingleOtpInput
      v-for="(_, i) in numInputs"
      :key="i"
      :value="otp[i]"
      :focus="activeInput === i"
      :separator="separator"
      :input-type="inputType"
      :inputmode="inputmode"
      :input-classes="inputClasses"
      :conditional-class="conditionalClass[i]"
      :is-last-child="i === numInputs - 1"
      :should-auto-focus="shouldAutoFocus"
      :is-disabled="isDisabled"
      @on-change="handleOnChange"
      @on-keydown="handleOnKeyDown"
      @on-paste="handleOnPaste"
      @on-focus="handleOnFocus(i)"
      @on-blur="handleOnBlur"
    />
  </div>
</template>
