import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import Giscus from './components/Giscus.vue'
import PostList from './components/PostList.vue'
import PostMeta from './components/PostMeta.vue'
import ArchiveList from './components/ArchiveList.vue'
import HeroTagline from './components/HeroTagline.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-after': () => h(Giscus),
      'home-features-after': () => h(PostList),
      'home-hero-info-after': () => h(HeroTagline),
    })
  },
  enhanceApp({ app }) {
    app.component('PostMeta', PostMeta)
    app.component('ArchiveList', ArchiveList)
  },
}
