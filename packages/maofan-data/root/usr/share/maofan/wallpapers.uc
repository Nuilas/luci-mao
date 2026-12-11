'use strict';
import * as fs from 'fs';

// External wallpaper scraping (cn.bing.com) is disabled in this hardened build.
// Only local wallpapers under /www/luci-static/maofan/background/ or CSS gradients are used.
const OUT_PATH = '/tmp/maofan-wallpapers.json';
const TMP_PATH = '/tmp/maofan-wallpapers.json.new';

let payload = {
	updated: time(),
	source: 'local',
	items: []
};

if (fs.writefile(TMP_PATH, sprintf('%J', payload))) {
	fs.rename(TMP_PATH, OUT_PATH);
	exit(0);
}
exit(1);
