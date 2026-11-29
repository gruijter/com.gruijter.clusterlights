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
  serviceUuid: 'ffd5',
  characteristicUuid: 'ffd9',
  on: hex('cc2333'),
  off: hex('cc2433'),
  mode: {
    wave: hex('bb2d0f44'), // pulsating red/green
    phase: hex('bb380f44'), // rainbow jumping
    phasedFadeAway: hex('bb250f44'), // pulsating rainbow
    phasedTwinkle: hex('bb300f44'), // rainbow strobe
    fadeAway: hex('bb2c0f44'),
    fastTwinkle: hex('bb370544'), // white strobe
    stayOn: hex('56ffffff00f0aa'), // full white
  },
  setRgb: (rgb) => hex(`56${rgb.hex}00f0aa`),
};

class HappyDevice extends GenericDevice {

  async onInit() {
    this.ds = deviceSpecifics;
    await super.onInit();
  }

}

module.exports = HappyDevice;
