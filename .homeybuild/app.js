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

const Homey = require('homey');
const Logger = require('./captureLogs');

class App extends Homey.App {

  async onInit() {
    if (!this.logger) this.logger = new Logger({ name: 'clusterLights', length: 200, homey: this.homey });
    process.on('unhandledRejection', (error) => this.error('unhandledRejection!', error));
    process.on('uncaughtException', (error) => this.error('uncaughtException!', error));
    this.homey
      .on('unload', () => {
        this.log('app unload called');
        this.logger.saveLogs();
      })
      .on('memwarn', () => this.error('memwarn!'));

    this.homey.flow.getActionCard('change_mode')
      .registerRunListener((args) => args.device.changeMode(args, 'flow'));
    this.homey.flow.getActionCard('change_random_mode')
      .registerRunListener((args) => args.device.changeRandomMode(args, 'flow'));

    this.log('Cluster Lights App is running!');
  }

  // frontend API
  deleteLogs() {
    return this.logger.deleteLogs();
  }

  getLogs() {
    return this.logger.logArray;
  }

}

module.exports = App;
