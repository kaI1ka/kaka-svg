<template>
  <view
    :class="rootClassStr"
    :style="rootStyleStr"
    @click="handleClick"
  >
    <view
      :class="spinWrapperClassStr"
      :style="spinWrapperStyleStr"
    >
      <view
        class="ka-svg__inner"
        :style="transformStyleStr"
      >
        <image
          v-if="dataUri && !hasError"
          class="ka-svg__media"
          :src="dataUri"
          :mode="normalizedMode"
          :draggable="false"
          @error="handleImageDecodeError"
        />
      </view>
    </view>

    <view v-if="isLoading" class="ka-svg__state">
      <slot name="loading" />
    </view>

    <view v-else-if="hasError" class="ka-svg__state">
      <slot name="error" />
    </view>
  </view>
</template>

<script>
import {
  formatUnit,
  processSvg,
  svgToDataUri,
  loadSvgSource
} from '../../common/svg-core.js'

function camelToKebab(str) {
  return String(str).replace(/[A-Z]/g, function (m) {
    return '-' + m.toLowerCase()
  })
}

function serializeCustomStyle(customStyle) {
  if (!customStyle) {
    return ''
  }
  if (typeof customStyle === 'string') {
    var trimmed = customStyle.trim()
    if (!trimmed) {
      return ''
    }
    return trimmed.charAt(trimmed.length - 1) === ';' ? trimmed : trimmed + ';'
  }
  if (typeof customStyle === 'object') {
    var parts = []
    var keys = Object.keys(customStyle)
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i]
      var v = customStyle[k]
      if (v !== null && v !== undefined && String(v).trim() !== '') {
        parts.push(camelToKebab(k) + ':' + String(v).trim() + ';')
      }
    }
    return parts.join('')
  }
  return ''
}

export default {
  name: 'KaSvg',
  options: {
    virtualHost: true,
    multipleSlots: true,
    styleIsolation: 'shared'
  },
  emits: ['click', 'load', 'error'],
  props: {
    src: {
      type: String,
      default: ''
    },
    color: {
      type: String,
      default: ''
    },
    colors: {
      type: Array,
      default: function () {
        return []
      }
    },
    colorMode: {
      type: String,
      default: 'unique'
    },
    colorMap: {
      type: Object,
      default: function () {
        return null
      }
    },
    size: {
      type: [Number, String],
      default: ''
    },
    width: {
      type: [Number, String],
      default: ''
    },
    height: {
      type: [Number, String],
      default: ''
    },
    mode: {
      type: String,
      default: 'aspectFit'
    },
    strokeWidth: {
      type: [Number, String],
      default: ''
    },
    rotate: {
      type: Number,
      default: 0
    },
    flip: {
      type: String,
      default: 'none'
    },
    spin: {
      type: Boolean,
      default: false
    },
    spinDuration: {
      type: Number,
      default: 1000
    },
    opacity: {
      type: Number,
      default: 1
    },
    bgColor: {
      type: String,
      default: ''
    },
    radius: {
      type: [Number, String],
      default: ''
    },
    padding: {
      type: [Number, String],
      default: ''
    },
    disabled: {
      type: Boolean,
      default: false
    },
    stopPropagation: {
      type: Boolean,
      default: false
    },
    cache: {
      type: Boolean,
      default: true
    },
    placeholderColor: {
      type: String,
      default: ''
    },
    debug: {
      type: Boolean,
      default: false
    },
    customClass: {
      type: String,
      default: ''
    },
    customStyle: {
      type: [String, Object],
      default: ''
    }
  },
  data: function () {
    return {
      rawSvgText: '',
      renderedSvgText: '',
      extractedColors: [],
      extractedUniqueColors: [],
      isLoading: false,
      hasError: false
    }
  },
  computed: {
    normalizedMode: function () {
      if (this.mode === 'aspectFill' || this.mode === 'scaleToFill') {
        return this.mode
      }
      return 'aspectFit'
    },
    normalizedStrokeWidth: function () {
      if (this.strokeWidth === null || this.strokeWidth === undefined || this.strokeWidth === '') {
        return ''
      }
      if (typeof this.strokeWidth === 'number') {
        return !isNaN(this.strokeWidth) && this.strokeWidth > 0 ? String(this.strokeWidth) : ''
      }
      return String(this.strokeWidth).trim()
    },
    rootClassStr: function () {
      var list = ['ka-svg']
      var rad = formatUnit(this.radius)
      if (rad || this.normalizedMode === 'aspectFill') {
        list.push('ka-svg--clip')
      }
      if (this.disabled) {
        list.push('ka-svg--disabled')
      }
      if (this.customClass && String(this.customClass).trim()) {
        list.push(String(this.customClass).trim())
      }
      return list.join(' ')
    },
    rootStyleStr: function () {
      var styles = []
      var w = formatUnit(this.width)
      var h = formatUnit(this.height)
      var s = formatUnit(this.size)

      if (w) {
        styles.push('width:' + w + ';')
      } else if (s) {
        styles.push('width:' + s + ';')
      }

      if (h) {
        styles.push('height:' + h + ';')
      } else if (s) {
        styles.push('height:' + s + ';')
      }

      if (this.isLoading && this.placeholderColor && this.placeholderColor.trim()) {
        styles.push('background-color:' + this.placeholderColor.trim() + ';')
      } else if (this.bgColor && this.bgColor.trim()) {
        styles.push('background-color:' + this.bgColor.trim() + ';')
      }

      var rad = formatUnit(this.radius)
      if (rad) {
        styles.push('border-radius:' + rad + ';')
      }

      var pad = formatUnit(this.padding)
      if (pad) {
        styles.push('padding:' + pad + ';')
      }

      var op = Number(this.opacity)
      if (isNaN(op)) {
        op = 1
      } else if (op < 0) {
        op = 0
      } else if (op > 1) {
        op = 1
      }
      if (this.disabled && op === 1) {
        styles.push('opacity:0.4;')
      } else if (op !== 1) {
        styles.push('opacity:' + op + ';')
      }

      var extra = serializeCustomStyle(this.customStyle)
      if (extra) {
        styles.push(extra)
      }
      return styles.join('')
    },
    spinWrapperClassStr: function () {
      return this.spin ? 'ka-svg__spin ka-svg--spin' : 'ka-svg__spin'
    },
    spinWrapperStyleStr: function () {
      if (this.spin && this.spinDuration > 0 && this.spinDuration !== 1000) {
        return 'animation-duration:' + this.spinDuration + 'ms;'
      }
      return ''
    },
    transformStyleStr: function () {
      var transforms = []
      var rot = Number(this.rotate)
      if (!isNaN(rot) && rot !== 0) {
        transforms.push('rotate(' + rot + 'deg)')
      }
      if (this.flip === 'horizontal') {
        transforms.push('scaleX(-1)')
      } else if (this.flip === 'vertical') {
        transforms.push('scaleY(-1)')
      } else if (this.flip === 'both') {
        transforms.push('scale(-1, -1)')
      }
      if (transforms.length > 0) {
        return 'transform:' + transforms.join(' ') + ';'
      }
      return ''
    },
    dataUri: function () {
      if (!this.renderedSvgText) {
        return ''
      }
      return svgToDataUri(this.renderedSvgText)
    }
  },
  watch: {
    src: function () {
      this.loadAndRender(false)
    },
    color: function () {
      this.reprocessIfReady()
    },
    colors: {
      deep: true,
      handler: function () {
        this.reprocessIfReady()
      }
    },
    colorMode: function () {
      this.reprocessIfReady()
    },
    colorMap: {
      deep: true,
      handler: function () {
        this.reprocessIfReady()
      }
    },
    normalizedStrokeWidth: function () {
      this.reprocessIfReady()
    },
    normalizedMode: function () {
      this.reprocessIfReady()
    }
  },
  created: function () {
    this._kaLoadTaskSeq = 0
    this._kaUnmounted = false
    this.loadAndRender(false)
  },
  beforeDestroy: function () {
    this.cleanup()
  },
  beforeUnmount: function () {
    this.cleanup()
  },
  methods: {
    cleanup: function () {
      this._kaUnmounted = true
      this._kaLoadTaskSeq = (this._kaLoadTaskSeq || 0) + 1
    },
    reprocessIfReady: function () {
      if (this.rawSvgText && !this.hasError) {
        this.syncProcessedSvg()
      }
    },
    syncProcessedSvg: function () {
      if (!this.rawSvgText) {
        this.renderedSvgText = ''
        this.extractedColors = []
        this.extractedUniqueColors = []
        return
      }

      var result = processSvg(this.rawSvgText, {
        color: this.color,
        colors: this.colors,
        colorMode: this.colorMode,
        colorMap: this.colorMap,
        strokeWidth: this.normalizedStrokeWidth,
        mode: this.normalizedMode
      })

      if (!result.svg) {
        this.renderedSvgText = ''
        this.hasError = true
        this.$emit('error', {
          message: '[kaka-svg] Invalid SVG content',
          src: this.src
        })
        return
      }

      this.renderedSvgText = result.svg
      this.extractedColors = result.colors
      this.extractedUniqueColors = result.uniqueColors

      if (this.debug) {
        console.log(
          '[kaka-svg] colors:',
          result.colors,
          '| uniqueColors:',
          result.uniqueColors
        )
      }

      this.$emit('load', {
        colors: result.colors,
        uniqueColors: result.uniqueColors,
        svg: result.svg
      })
    },
    loadAndRender: function (forceNoCache) {
      var self = this
      var currentSrc = String(this.src || '').trim()
      this._kaLoadTaskSeq = (this._kaLoadTaskSeq || 0) + 1
      var taskId = this._kaLoadTaskSeq

      if (!currentSrc) {
        this.isLoading = false
        this.hasError = false
        this.rawSvgText = ''
        this.syncProcessedSvg()
        return
      }

      this.hasError = false
      var isInline =
        currentSrc.charAt(0) === '<' ||
        currentSrc.toLowerCase().indexOf('data:image/svg+xml') === 0
      this.isLoading = !isInline

      var useCache = forceNoCache ? false : this.cache
      loadSvgSource(currentSrc, useCache)
        .then(function (svgContent) {
          if (self._kaUnmounted || taskId !== self._kaLoadTaskSeq) {
            return
          }
          self.isLoading = false
          if (!svgContent || !String(svgContent).trim()) {
            self.hasError = true
            self.rawSvgText = ''
            self.syncProcessedSvg()
            self.$emit('error', {
              message: '[kaka-svg] Empty SVG source',
              src: currentSrc
            })
            return
          }
          self.rawSvgText = svgContent
          self.syncProcessedSvg()
        })
        .catch(function (err) {
          if (self._kaUnmounted || taskId !== self._kaLoadTaskSeq) {
            return
          }
          self.isLoading = false
          self.hasError = true
          self.rawSvgText = ''
          self.syncProcessedSvg()
          var msg = (err && err.message) || String(err || '[kaka-svg] Failed to load SVG')
          if (self.debug) {
            console.error(msg)
          }
          self.$emit('error', {
            message: msg,
            src: currentSrc
          })
        })
    },
    handleImageDecodeError: function () {
      if (this._kaUnmounted || !this.renderedSvgText) {
        return
      }
      this.hasError = true
      this.$emit('error', {
        message: '[kaka-svg] SVG image decode failed',
        src: this.src
      })
    },
    handleClick: function (e) {
      if (this.stopPropagation && e && typeof e.stopPropagation === 'function') {
        e.stopPropagation()
      }
      if (this.disabled) {
        return
      }
      this.$emit('click', e)
    },
    reload: function () {
      this.loadAndRender(true)
    },
    getColors: function () {
      return this.extractedColors.slice()
    },
    getUniqueColors: function () {
      return this.extractedUniqueColors.slice()
    },
    getSvgHtml: function () {
      return this.renderedSvgText
    }
  }
}
</script>

<style>
@keyframes kaSvgSpin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.ka-svg {
  display: flex;
  width: 24px;
  height: 24px;
  position: relative;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-sizing: border-box;
}

.ka-svg--clip {
  overflow: hidden;
}

.ka-svg__spin {
  display: flex;
  flex: 1;
  width: 100%;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ka-svg--spin {
  animation-name: kaSvgSpin;
  animation-duration: 1000ms;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.ka-svg__inner {
  display: flex;
  flex: 1;
  width: 100%;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ka-svg__media {
  display: block;
  flex: 1;
  width: 100%;
  height: 100%;
}

.ka-svg__state {
  display: flex;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

/* #ifdef WEB || H5 */
.ka-svg {
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
}

.ka-svg--disabled {
  cursor: not-allowed;
}
/* #endif */
</style>
