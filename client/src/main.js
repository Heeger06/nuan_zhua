import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElAlert from 'element-plus/es/components/alert/index';
import ElButton from 'element-plus/es/components/button/index';
import ElCard from 'element-plus/es/components/card/index';
import ElConfigProvider from 'element-plus/es/components/config-provider/index';
import ElDatePicker from 'element-plus/es/components/date-picker/index';
import { ElDescriptions, ElDescriptionsItem } from 'element-plus/es/components/descriptions/index';
import ElDialog from 'element-plus/es/components/dialog/index';
import ElDrawer from 'element-plus/es/components/drawer/index';
import ElEmpty from 'element-plus/es/components/empty/index';
import { ElForm, ElFormItem } from 'element-plus/es/components/form/index';
import ElInput from 'element-plus/es/components/input/index';
import ElInputNumber from 'element-plus/es/components/input-number/index';
import { ElLoading } from 'element-plus/es/components/loading/index';
import { ElMenu, ElMenuItem } from 'element-plus/es/components/menu/index';
import ElPagination from 'element-plus/es/components/pagination/index';
import ElPopover from 'element-plus/es/components/popover/index';
import { ElRadio, ElRadioGroup } from 'element-plus/es/components/radio/index';
import { ElOption, ElSelect } from 'element-plus/es/components/select/index';
import ElSwitch from 'element-plus/es/components/switch/index';
import { ElTable, ElTableColumn } from 'element-plus/es/components/table/index';
import { ElTabPane, ElTabs } from 'element-plus/es/components/tabs/index';
import ElTag from 'element-plus/es/components/tag/index';
import { ElTimeline, ElTimelineItem } from 'element-plus/es/components/timeline/index';
import ElUpload from 'element-plus/es/components/upload/index';

import 'element-plus/es/components/base/style/css';
import 'element-plus/es/components/alert/style/css';
import 'element-plus/es/components/button/style/css';
import 'element-plus/es/components/card/style/css';
import 'element-plus/es/components/date-picker/style/css';
import 'element-plus/es/components/descriptions/style/css';
import 'element-plus/es/components/dialog/style/css';
import 'element-plus/es/components/drawer/style/css';
import 'element-plus/es/components/empty/style/css';
import 'element-plus/es/components/form/style/css';
import 'element-plus/es/components/input/style/css';
import 'element-plus/es/components/input-number/style/css';
import 'element-plus/es/components/loading/style/css';
import 'element-plus/es/components/menu/style/css';
import 'element-plus/es/components/message/style/css';
import 'element-plus/es/components/message-box/style/css';
import 'element-plus/es/components/pagination/style/css';
import 'element-plus/es/components/popover/style/css';
import 'element-plus/es/components/radio/style/css';
import 'element-plus/es/components/select/style/css';
import 'element-plus/es/components/switch/style/css';
import 'element-plus/es/components/table/style/css';
import 'element-plus/es/components/tabs/style/css';
import 'element-plus/es/components/tag/style/css';
import 'element-plus/es/components/timeline/style/css';
import 'element-plus/es/components/upload/style/css';

import App from './App.vue';
import router from './router';
import './styles/index.css';

const app = createApp(App);
const elementComponents = [
  ElAlert,
  ElButton,
  ElCard,
  ElConfigProvider,
  ElDatePicker,
  ElDescriptions,
  ElDescriptionsItem,
  ElDialog,
  ElDrawer,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMenu,
  ElMenuItem,
  ElOption,
  ElPagination,
  ElPopover,
  ElRadio,
  ElRadioGroup,
  ElSelect,
  ElSwitch,
  ElTable,
  ElTableColumn,
  ElTabPane,
  ElTabs,
  ElTag,
  ElTimeline,
  ElTimelineItem,
  ElUpload
];

elementComponents.forEach((component) => {
  app.component(component.name, component);
});

app.use(ElLoading);
app.use(createPinia());
app.use(router);
app.mount('#app');