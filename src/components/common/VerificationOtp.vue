<script lang="ts" setup>
interface propsInterface {
  type?: string
  label?: string
  modelValue: string
  error?: boolean
  errorMsg?: string
  rightIcon?: boolean
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  withError?: boolean
  countdown: string
}
const prop = withDefaults(defineProps<propsInterface>(), {
  error: false,
  errorMsg: 'Tidak boleh kosong',
  withError: true,
})
const emits = defineEmits([
  'update:modelValue',
  'change',
  'blur',
  'keypress',
  'keydown',
  'keyup',
  'keyup.enter',
  'keypress.enter',
  'keyup.tab',
  'keydown.tab',
  'click',
  'onClickField',
  'onFocus',
  'onComplete',
])
const data = reactive({
  otp1: '',
  otp2: '',
  otp3: '',
  otp4: '',
  otp5: '',
  otp6: '',
})

function clickEvent(e: any, last: string) {
  if (e.target.value.length)
    document.getElementById(last)?.focus()

  emits('keypress', e)
}
function updateValue() {
  const val = data.otp1.concat(data.otp2, data.otp3, data.otp4, data.otp5, data.otp6)
  emits('update:modelValue', val)
  emits('onComplete')
}
</script>

<template>
  <div class="r-fullCenter-flex r-mtb-16">
    <p>{{ prop.countdown }}</p>
  </div>
  <div class="r-fullCenter-flex">
    <input id="otp-1" v-model="data.otp1" maxlength="1" class="s-otp-input" @keypress="clickEvent($event, 'otp-2')">
    <input id="otp-2" v-model="data.otp2" maxlength="1" class="s-otp-input" @keypress="clickEvent($event, 'otp-3')">
    <input id="otp-3" v-model="data.otp3" maxlength="1" class="s-otp-input" @keypress="clickEvent($event, 'otp-4')">
    <input id="otp-4" v-model="data.otp4" maxlength="1" class="s-otp-input" @keypress="clickEvent($event, 'otp-5')">
    <input id="otp-5" v-model="data.otp5" maxlength="1" class="s-otp-input" @keypress="clickEvent($event, 'otp-6')">
    <input id="otp-6" v-model="data.otp6" maxlength="1" class="s-otp-input" @input="updateValue()">
  </div>
</template>
