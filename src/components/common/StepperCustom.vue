<script lang="ts" setup>
interface propsInterface {
  item: [];
  activeId: number;
  withBorders: boolean;
}
const props = withDefaults(defineProps<propsInterface>(), {
  activeId: 1,
  withBorders: true,
})

const statusOf = (index: number) => {
  const step = index + 1
  if (step < props.activeId) return 'done'
  if (step === props.activeId) return 'active'
  return 'upcoming'
}
</script>

<template>
  <div>
    <hr v-if="withBorders" class="border-1-solid-white">
    <div class="stepper">
      <div
        v-for="(i, index) in props.item"
        :key="`step-${index}`"
        class="stepper__step"
        :class="`stepper__step--${statusOf(index)}`">
        <div class="stepper__node">
          <span
            v-if="index < props.item.length - 1"
            class="stepper__connector"
            :class="{ 'stepper__connector--filled': index + 1 < props.activeId }" />
          <div class="stepper__indicator">
            <svg
              v-if="statusOf(index) === 'done'"
              class="stepper__check"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg">
              <path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round" />
            </svg>
            <span v-else class="stepper__number">{{ index + 1 }}</span>
          </div>
        </div>
        <p class="stepper__label">{{ i }}</p>
      </div>
    </div>
    <hr v-if="withBorders" class="border-1-solid-white">
  </div>
</template>

<style scoped>
.stepper {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin: 24px 4px;
}

.stepper__step {
  position: relative;
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
}

.stepper__node {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

/* Connector line that starts from this node and reaches the next one */
.stepper__connector {
  position: absolute;
  top: 50%;
  left: calc(50% + 22px);
  right: calc(-50% + 22px);
  height: 3px;
  transform: translateY(-50%);
  background-color: #e4e9ec;
  border-radius: 999px;
  overflow: hidden;
  transition: background-color 0.35s ease;
}

.stepper__connector--filled {
  background-color: #1faf38;
}

.stepper__indicator {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #ffffff;
  border: 2px solid #e4e9ec;
  color: #999fa3;
  font-weight: 700;
  font-size: 15px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.stepper__number {
  line-height: 1;
}

.stepper__check {
  width: 22px;
  height: 22px;
}

.stepper__label {
  margin-top: 12px;
  font-size: 13px;
  font-weight: 500;
  color: #999fa3;
  text-align: center;
  transition: color 0.3s ease;
}

/* ---- Completed ---- */
.stepper__step--done .stepper__indicator {
  background-color: #1faf38;
  border-color: #1faf38;
  color: #ffffff;
}

.stepper__step--done .stepper__label {
  color: #17802a;
  font-weight: 600;
}

/* ---- Active (highlighted) ---- */
.stepper__step--active .stepper__indicator {
  background: linear-gradient(135deg, #1faf38 0%, #17802a 100%);
  border-color: #1faf38;
  color: #ffffff;
  transform: scale(1.15);
  box-shadow:
    0 0 0 6px rgba(31, 175, 56, 0.18),
    0 6px 16px rgba(31, 175, 56, 0.35);
  animation: stepper-pulse 2s ease-in-out infinite;
}

.stepper__step--active .stepper__label {
  color: #1faf38;
  font-weight: 700;
}

@keyframes stepper-pulse {
  0%,
  100% {
    box-shadow:
      0 0 0 6px rgba(31, 175, 56, 0.18),
      0 6px 16px rgba(31, 175, 56, 0.35);
  }
  50% {
    box-shadow:
      0 0 0 10px rgba(31, 175, 56, 0.08),
      0 6px 16px rgba(31, 175, 56, 0.35);
  }
}

@media (max-width: 640px) {
  .stepper__indicator {
    width: 34px;
    height: 34px;
    font-size: 13px;
  }
  .stepper__label {
    font-size: 11px;
  }
  .stepper__connector {
    left: calc(50% + 19px);
    right: calc(-50% + 19px);
  }
}
</style>
