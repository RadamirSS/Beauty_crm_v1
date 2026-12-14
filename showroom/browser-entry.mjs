import {installDemoRuntime} from './demo-adapter.js';
window.__BEAUTY_SHARED__=BEAUTY_SHARED;
installDemoRuntime({window,location,localStorage,document,history,sessionStorage,shared:BEAUTY_SHARED});
