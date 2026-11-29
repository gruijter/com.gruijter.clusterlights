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

const GenericDevice = require('../../lib/generic_device');

const hex = (string) => Buffer.from(string, 'hex');

const deviceSpecifics = {
  serviceUuid: 'fff0',
  characteristicUuid: 'fff1',
  on: hex('01010101'),
  off: hex('01010100'),
  mode: {
    wave: hex('0501020301'),
    phase: hex('0501020302'),
    phasedFadeAway: hex('0501020304'),
    phasedTwinkle: hex('0501020308'),
    fadeAway: hex('0501020310'),
    fastTwinkle: hex('0501020320'),
    stayOn: hex('0501020340'),
  },
  // level 10 - 99 (0x0a - 0x63)
  dimLevel: (value) => hex(`030101${Math.round(10 + Math.min(Math.max(value, 0), 1) * 89).toString(16).padStart(2, '0')}`),
};

class ClusterLightDevice extends GenericDevice {

  async onInit() {
    this.ds = deviceSpecifics;
    await super.onInit();
  }

}

module.exports = ClusterLightDevice;
