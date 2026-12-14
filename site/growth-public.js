import {api} from './client.js';
import {language} from './i18n.js';
import {renderClientPortal} from './growth-ui.js';
renderClientPortal(document.getElementById('portal-main'),language,api);
