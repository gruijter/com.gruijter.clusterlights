/*
Copyright 2018 - 2026, Robin de Gruijter (gruijter@hotmail.com)

This file is part of com.gruijter.clusterlights.

com.gruijter.clusterlights is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

com.gruijter.clusterlights is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with com.gruijter.clusterlights. If not, see <http://www.gnu.org/licenses/>.
*/

'use strict';

const { Driver } = require('homey');

/**
 * Base class for a BLE light driver. A driver sets `this.ds` (its specifics) before calling
 * super.onInit(). Pairing lists lights advertising `ds.discoveryServiceUuid`, or, without it,
 * all lights whose local name contains `ds.localNameFilter`.
 */
class BLELightDriver extends Driver {

  async onInit() {
    this.log(`${this.constructor.name} onInit`);
  }

  async onPairListDevices() {
    this.log('device discovery started');
    const { discoveryServiceUuid, localNameFilter } = this.ds;
    const found = await this.homey.ble.discover(discoveryServiceUuid ? [discoveryServiceUuid] : []);
    const lights = found.filter((adv) => !localNameFilter || (adv.localName || '').includes(localNameFilter));
    this.log(`found ${lights.length} of ${found.length} BLE devices`);
    return lights.map((adv) => ({
      name: adv.localName ? `${adv.localName} ${adv.uuid.slice(-4)}` : adv.uuid,
      data: { id: adv.uuid },
    }));
  }

}

module.exports = BLELightDriver;
