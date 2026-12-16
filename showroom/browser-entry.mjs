import {installDemoRuntime} from './demo-adapter.js';
import {enrichBrowserFixtures} from './browser-fixtures.js';
window.__BEAUTY_SHARED__=BEAUTY_SHARED;
if(!BEAUTY_SHARED){
 window.addEventListener('storage',e=>{if(e.key==='beauty-showroom-reset-version'){for(const k of ['beauty-booking','beauty-booking-nails','beauty-booking-salon','beauty-package-view-legacy','beauty-package-view-nails','beauty-package-view-salon'])sessionStorage.removeItem(k);location.reload();}});
}
installDemoRuntime({window,location,localStorage,document,history,sessionStorage,shared:BEAUTY_SHARED,browserFixtures:BEAUTY_SHARED?null:enrichBrowserFixtures});
