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

// 25%, 50%, 75%, 100%
const dimLevels = [hex('5451f009a5aca4'), hex('545158a10d040d'), hex('5451a45df1f8f2'), hex('545169903c353e')];

const deviceSpecifics = {
  serviceUuid: '1000',
  characteristicUuid: '1001',
  on: hex('54507e87292b'),
  off: hex('545020d97774'),
  mode: {
    wave: hex('545043ba1615'), // waves
    phase: hex('5450827bd7d5'), // sequence
    phasedFadeAway: hex('545007fe5257'), // slow glow
    phasedTwinkle: hex('54500bf25e5a'), // chase flash
    fadeAway: hex('5450f60fa3a4'), // slow fade
    fastTwinkle: hex('54509f66cacc'), // twinkle flash
    stayOn: hex('54511de448414a'), // steady dimmer
  },
  dimLevel: (value) => dimLevels[Math.min(Math.max(Math.floor(value * 4), 0), 3)],
};

class LumineoDevice extends GenericDevice {

  async onInit() {
    this.ds = deviceSpecifics;
    await super.onInit();
  }

}

module.exports = LumineoDevice;
