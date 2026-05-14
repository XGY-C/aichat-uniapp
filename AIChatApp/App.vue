<script>
export default {
  onLaunch: function() {
    console.log('AI Chat Pro App Launch')
    // 初始化全局数据
    uni.setStorageSync('app_version', '1.0.0')
  },
  onShow: function() {
    console.log('AI Chat Pro App Show')
  },
  onHide: function() {
    console.log('AI Chat Pro App Hide')
  }
}
</script>

<style lang="scss">
/* 全局样式 */
@import './styles/variables.scss';
@import './styles/common.scss';

page {
  background-color: $bg-color;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 28rpx;
  line-height: 1.5;
  color: $text-color;
}

/* 隐藏滚动条但保留功能 */
::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
  color: transparent;
}
</style>
