<template>
  <scroll-view class="hub-page" scroll-y>
    <view class="hub-header">
      <text class="hub-title">kaka-plugins (uni-app)</text>
      <text class="hub-subtitle">传统 uni-app（Vue 2 / Vue 3、H5、App-Vue、全小程序）演练场</text>
    </view>

    <view class="plugin-list">
      <view
        v-for="item in plugins"
        :key="item.id"
        class="plugin-card"
        @click="openPlugin(item.path)"
      >
        <view class="plugin-card__icon">
          <ka-svg
            :src="item.icon"
            :colors="item.colors"
            :size="36"
          />
        </view>
        <view class="plugin-card__body">
          <view class="plugin-card__top">
            <text class="plugin-card__name">{{ item.name }}</text>
            <view class="plugin-card__badge">
              <text class="plugin-card__badge-text">{{ item.version }}</text>
            </view>
          </view>
          <text class="plugin-card__desc">{{ item.desc }}</text>
        </view>
        <text class="plugin-card__arrow">›</text>
      </view>
    </view>
  </scroll-view>
</template>

<script>
export default {
  data: function () {
    return {
      plugins: [
        {
          id: 'kaka-svg',
          name: 'kaka-svg (<ka-svg>)',
          version: 'v2.0.0',
          desc: '全端表现一致的多颜色 SVG 矢量渲染组件，支持调色板去重/顺序/字典着色、四种数据源、三态缩放与旋转动画',
          icon: '/static/kaka-svg/multi-palette.svg',
          colors: ['#1E293B', '#3B82F6', '#10B981'],
          path: '/pages/kaka-svg/index'
        }
      ]
    }
  },
  methods: {
    openPlugin: function (path) {
      uni.navigateTo({
        url: path
      })
    }
  }
}
</script>

<style>
.hub-page {
  min-height: 100vh;
  background-color: #f5f7fa;
}

.hub-header {
  display: flex;
  flex-direction: column;
  padding: 28px 20px 16px 20px;
}

.hub-title {
  font-size: 24px;
  font-weight: bold;
  color: #0f172a;
  margin-bottom: 6px;
}

.hub-subtitle {
  font-size: 13px;
  color: #64748b;
}

.plugin-list {
  padding: 8px 16px 32px 16px;
}

.plugin-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  background-color: #ffffff;
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 12px;
}

.plugin-card__icon {
  display: flex;
  width: 52px;
  height: 52px;
  border-radius: 12px;
  background-color: #f1f5f9;
  align-items: center;
  justify-content: center;
  margin-right: 14px;
  flex-shrink: 0;
}

.plugin-card__body {
  display: flex;
  flex-direction: column;
  flex: 1;
  margin-right: 8px;
}

.plugin-card__top {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 6px;
}

.plugin-card__name {
  font-size: 16px;
  font-weight: bold;
  color: #0f172a;
  margin-right: 8px;
}

.plugin-card__badge {
  background-color: #eff6ff;
  border-radius: 6px;
  padding: 2px 6px;
}

.plugin-card__badge-text {
  font-size: 11px;
  color: #2563eb;
}

.plugin-card__desc {
  font-size: 12px;
  color: #64748b;
  line-height: 18px;
}

.plugin-card__arrow {
  font-size: 22px;
  color: #94a3b8;
}
</style>
