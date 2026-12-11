<template>
  <view class="demo-page">
    <!-- 1. 多颜色着色模式 -->
    <view class="card">
      <text class="card-title">1. 多颜色模式（默认 unique 调色板 / index 顺序 / colorMap / 单色）</text>
      <text class="card-hint">测试图标含 6 个着色节点（含 style 属性与 &lt;style&gt; 类），去重后共 3 种原色</text>

      <view class="preview-row">
        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/multi-palette.svg"
            :size="56"
            @load="onPaletteLoad"
          />
          <text class="preview-label">原图默认</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/multi-palette.svg"
            :colors="activePalette"
            :size="56"
          />
          <text class="preview-label">unique 调色</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/multi-palette.svg"
            :colors="['', '#F97316', '#8B5CF6']"
            :size="56"
          />
          <text class="preview-label">空串跳首槽</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/multi-palette.svg"
            :colors="['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899']"
            color-mode="index"
            :size="56"
          />
          <text class="preview-label">index 六色</text>
        </view>
      </view>

      <view class="preview-row">
        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/multi-palette.svg"
            :color-map="demoColorMap"
            :size="52"
          />
          <text class="preview-label">colorMap 字典</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/multi-palette.svg"
            color="#6366F1"
            :size="52"
          />
          <text class="preview-label">color 单色</text>
        </view>
      </view>

      <view class="btn-row">
        <view class="btn" @click="switchPalette">
          <text class="btn-text">切换 unique 调色板 ({{ paletteIndex + 1 }}/3)</text>
        </view>
      </view>
      <text class="status-text">提取结果：共 {{ detectedTotal }} 处颜色 | 去重调色板: {{ detectedUnique }}</text>
    </view>

    <!-- 2. 特殊 SVG 格式兼容 -->
    <view class="card">
      <text class="card-title">2. 渐变保护、无色 Iconfont 与 currentColor 线性粗细</text>
      <text class="card-hint">同页多渐变实例无 ID 冲突；无 fill 属性自动补色；stroke-width 动态调节</text>

      <view class="preview-row">
        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/gradient-flame.svg"
            :colors="['#F43F5E', '#FB923C', '#FEF08A']"
            :size="52"
          />
          <text class="preview-label">暖色渐变</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/gradient-flame.svg"
            :colors="['#4F46E5', '#06B6D4', '#E0E7FF']"
            :size="52"
          />
          <text class="preview-label">冷色同 ID</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/iconfont-pure.svg"
            color="#F59E0B"
            :size="52"
          />
          <text class="preview-label">无色纯路径</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/lucide-outline.svg"
            color="#0EA5E9"
            :stroke-width="strokeWidthVal"
            :size="52"
          />
          <text class="preview-label">粗细 {{ strokeWidthVal }}</text>
        </view>
      </view>

      <view class="btn-row">
        <view class="btn" @click="cycleStrokeWidth">
          <text class="btn-text">切换线性粗细 strokeWidth ({{ strokeWidthVal }})</text>
        </view>
      </view>
    </view>

    <!-- 3. 四类输入源与错误插槽 -->
    <view class="card">
      <text class="card-title">3. 四类数据源（本地文件 / XML 字符串 / Data URI / 错误兜底插槽）</text>

      <view class="preview-row">
        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/spinner.svg"
            :colors="['#DBEAFE', '#2563EB']"
            :size="48"
          />
          <text class="preview-label">本地 static</text>
        </view>

        <view class="preview-item">
          <ka-svg
            :src="inlineSvgXml"
            :colors="['#10B981', '#ECFDF5']"
            :size="48"
          />
          <text class="preview-label">XML 字符串</text>
        </view>

        <view class="preview-item">
          <ka-svg
            :src="inlineDataUri"
            color="#EC4899"
            :size="48"
          />
          <text class="preview-label">DataURI 重染色</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/not-exist.svg"
            :size="48"
            bg-color="#FEF2F2"
            :radius="10"
          >
            <template #error>
              <text class="err-slot-text">失败</text>
            </template>
          </ka-svg>
          <text class="preview-label">#error 插槽</text>
        </view>
      </view>
    </view>

    <!-- 4. 三态缩放裁剪全端一致性 -->
    <view class="card">
      <text class="card-title">4. 缩放模式全端对齐（3:1 宽图放入 84×84 正方形容器）</text>

      <view class="preview-row">
        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/wide-banner.svg"
            mode="aspectFit"
            :size="84"
            bg-color="#F1F5F9"
            :radius="8"
          />
          <text class="preview-label">aspectFit</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/wide-banner.svg"
            mode="aspectFill"
            :size="84"
            bg-color="#F1F5F9"
            :radius="8"
          />
          <text class="preview-label">aspectFill</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/wide-banner.svg"
            mode="scaleToFill"
            :size="84"
            bg-color="#F1F5F9"
            :radius="8"
          />
          <text class="preview-label">scaleToFill</text>
        </view>
      </view>
    </view>

    <!-- 5. 变换、动画、容器装饰、外部 class 与禁用点击 -->
    <view class="card">
      <text class="card-title">5. 旋转 / 镜像 / Spin 动画 / 容器样式 / 外部 class 覆盖</text>

      <view class="preview-row">
        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/lucide-outline.svg"
            color="#2563EB"
            :rotate="rotateDeg"
            :flip="flipMode"
            bg-color="#EFF6FF"
            :radius="12"
            :padding="8"
            :size="52"
            @click="onIconClick"
          />
          <text class="preview-label">{{ rotateDeg }}° / {{ flipMode }}</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/spinner.svg"
            :colors="['#E2E8F0', '#3B82F6']"
            :spin="isSpinning"
            :spin-duration="800"
            :size="48"
          />
          <text class="preview-label">spin: {{ isSpinning ? '开' : '关' }}</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/iconfont-pure.svg"
            color="#EF4444"
            disabled
            :size="48"
            @click="onIconClick"
          />
          <text class="preview-label">disabled</text>
        </view>

        <view class="preview-item">
          <ka-svg
            src="/static/kaka-svg/iconfont-pure.svg"
            color="#10B981"
            class="external-size-box"
          />
          <text class="preview-label">class 60px</text>
        </view>
      </view>

      <view class="btn-row">
        <view class="btn btn--small" @click="addRotate">
          <text class="btn-text">旋转 +45°</text>
        </view>
        <view class="btn btn--small" @click="cycleFlip">
          <text class="btn-text">翻转: {{ flipMode }}</text>
        </view>
        <view class="btn btn--small" @click="toggleSpin">
          <text class="btn-text">{{ isSpinning ? '暂停旋转' : '开启旋转' }}</text>
        </view>
      </view>
      <text class="status-text">第一个图标点击计数（disabled 图标点击不累加）：{{ clickCount }}</text>
    </view>
  </view>
</template>

<script>
import { svgToDataUri } from '@/uni_modules/kaka-svg/common/svg-core.js'

var PALETTES = [
  ['#0F172A', '#8B5CF6', '#EC4899'],
  ['#064E3B', '#10B981', '#F59E0B'],
  ['#7C2D12', '#F97316', '#38BDF8']
]

var STROKE_STEPS = [1.2, 2, 3.2]
var FLIP_OPTIONS = ['none', 'horizontal', 'vertical', 'both']

export default {
  data: function () {
    return {
      paletteIndex: 0,
      demoColorMap: {
        '#1e293b': '#312E81',
        '#3b82f6': '#A855F7',
        '#10b981': '#F43F5E'
      },
      detectedTotal: 0,
      detectedUnique: '',
      strokeStepIdx: 1,
      inlineSvgXml:
        '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#3B82F6"/><path d="M15 24.5 L21.5 31 L34 18" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
      inlineDataUri: svgToDataUri(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#333333" d="M16 4 L28 16 L16 28 L4 16 Z"/></svg>'
      ),
      rotateDeg: 0,
      flipIdx: 0,
      isSpinning: true,
      clickCount: 0
    }
  },
  computed: {
    activePalette: function () {
      return PALETTES[this.paletteIndex]
    },
    strokeWidthVal: function () {
      return STROKE_STEPS[this.strokeStepIdx]
    },
    flipMode: function () {
      return FLIP_OPTIONS[this.flipIdx]
    }
  },
  methods: {
    switchPalette: function () {
      this.paletteIndex = (this.paletteIndex + 1) % PALETTES.length
    },
    onPaletteLoad: function (detail) {
      this.detectedTotal = detail.colors.length
      this.detectedUnique = detail.uniqueColors.join(', ')
    },
    cycleStrokeWidth: function () {
      this.strokeStepIdx = (this.strokeStepIdx + 1) % STROKE_STEPS.length
    },
    addRotate: function () {
      this.rotateDeg = (this.rotateDeg + 45) % 360
    },
    cycleFlip: function () {
      this.flipIdx = (this.flipIdx + 1) % FLIP_OPTIONS.length
    },
    toggleSpin: function () {
      this.isSpinning = !this.isSpinning
    },
    onIconClick: function () {
      this.clickCount += 1
    }
  }
}
</script>

<style>
.demo-page {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 12px;
  box-sizing: border-box;
}

.card {
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 14px;
}

.card-title {
  font-size: 14px;
  font-weight: bold;
  color: #0f172a;
  margin-bottom: 4px;
}

.card-hint {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 12px;
}

.preview-row {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: flex-end;
  margin-top: 6px;
}

.preview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-right: 16px;
  margin-bottom: 12px;
}

.preview-label {
  font-size: 11px;
  color: #475569;
  margin-top: 6px;
}

.btn-row {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  margin-top: 6px;
}

.btn {
  background-color: #2563eb;
  border-radius: 8px;
  padding: 8px 14px;
  margin-right: 10px;
  margin-bottom: 6px;
  cursor: pointer;
}

.btn--small {
  padding: 7px 12px;
}

.btn-text {
  color: #ffffff;
  font-size: 12px;
}

.status-text {
  font-size: 11px;
  color: #64748b;
  margin-top: 6px;
}

.err-slot-text {
  font-size: 11px;
  color: #ef4444;
}

.external-size-box {
  width: 60px;
  height: 60px;
}
</style>
