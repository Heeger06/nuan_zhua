<script setup>
const title = '\u6696\u722a\u6d41\u6d6a\u52a8\u7269\u667a\u80fd\u767b\u8bb0\u4e0e\u6551\u52a9\u7cfb\u7edf';
const readyText = '\u524d\u7aef\u57fa\u7840\u73af\u5883\u5df2\u521d\u59cb\u5316';
const nextText = '\u4e0b\u4e00\u6b65\u5c06\u63a5\u5165\u767b\u5f55\u3001\u6ce8\u518c\u4e0e\u6743\u9650\u83dc\u5355';
const stackTitle = '\u6280\u672f\u6808';
const stack = ['Vue 3', 'Vite', 'Vue Router', 'Pinia', 'Element Plus', 'ECharts', 'Axios'];
</script>

<template>
  <main class="home">
    <el-card class="home__card" shadow="never">
      <div class="home__brand">Warm Paw</div>
      <h1>{{ title }}</h1>
      <el-tag type="success" effect="light" size="large">{{ readyText }}</el-tag>
      <p class="home__description">{{ nextText }}</p>

      <el-divider />

      <h2>{{ stackTitle }}</h2>
      <div class="home__stack">
        <el-tag v-for="item in stack" :key="item" effect="plain">{{ item }}</el-tag>
      </div>
    </el-card>
  </main>
</template>

<style scoped>
.home {
  display: grid;
  min-height: 100vh;
  padding: 32px;
  place-items: center;
  background:
    radial-gradient(circle at 15% 15%, rgba(122, 185, 154, 0.24), transparent 30%),
    radial-gradient(circle at 85% 80%, rgba(238, 184, 111, 0.22), transparent 32%),
    #f4f7f5;
}

.home__card {
  width: min(760px, 100%);
  border: 1px solid #dfe9e2;
  border-radius: 24px;
  padding: 20px;
}

.home__brand {
  margin-bottom: 12px;
  color: #4c8a68;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

h1 {
  margin: 0 0 18px;
  color: #24352a;
  font-size: clamp(28px, 5vw, 44px);
  line-height: 1.25;
}

h2 {
  margin: 0 0 16px;
  color: #3a5142;
  font-size: 18px;
}

.home__description {
  margin: 20px 0 0;
  color: #6b7b70;
  font-size: 16px;
}

.home__stack {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
</style>