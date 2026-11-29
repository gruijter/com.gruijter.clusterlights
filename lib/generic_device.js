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

const { Device } = require('homey');

const IDLE_DISCONNECT_MS = 30 * 1000;
const MAX_PENDING = 10;

/**
 * Converts HSB to RGB.
 * @param {number} hue 0 - 1
 * @param {number} sat 0 - 1
 * @param {number} dim 0 - 1
 * @returns {{ r: number, g: number, b: number, hex: string }} r, g, b 0 - 255
 */
const hsbToRgb = (hue, sat, dim) => {
  const i = Math.floor(hue * 6);
  const f = hue * 6 - i;
  const p = dim * (1 - sat);
  const q = dim * (1 - f * sat);
  const t = dim * (1 - (1 - f) * sat);
  const [red, green, blue] = [
    [dim, t, p], [q, dim, p], [p, dim, t], [p, q, dim], [t, p, dim], [dim, p, q],
  ][i % 6];
  const [r, g, b] = [red, green, blue].map((v) => Math.round(v * 255));
  const hex = [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  return {
    r, g, b, hex,
  };
};

/**
 * Base class for a write-only BLE light. A driver's device sets `this.ds` (its specifics) before
 * calling super.onInit(). Commands run one at a time; the light is disconnected after
 * IDLE_DISCONNECT_MS without commands, because a BLE light accepts only one connection.
 */
class BLELightDevice extends Device {

  async onInit() {
    this.log('device init:', this.getName(), 'id:', this.getData().id);
    this.queue = Promise.resolve();
    this.pending = 0;
    this.advertisement = null;
    this.peripheral = null;
    this.registerListeners();
    // Connect at start so the first command is fast; the light may be out of range or switched off.
    this.enqueue(() => this.connect()).catch((error) => this.log('not reachable at start:', error.message));
  }

  async onUninit() {
    this.homey.clearTimeout(this.idleTimer);
    await this.disconnect();
  }

  async onDeleted() {
    this.log(`${this.getName()} has been deleted`);
    await this.onUninit();
  }

  async onRenamed(name) {
    this.log(`${name} was renamed`);
  }

  /**
   * Runs task after all earlier tasks are done.
   * @param {Function} task async function
   * @param {boolean} [scheduleIdle] (re)start the idle disconnect timer when the queue is empty
   * @returns {Promise} result of task
   */
  enqueue(task, scheduleIdle = true) {
    if (this.pending >= MAX_PENDING) return Promise.reject(Error(this.homey.__('errors.busy')));
    this.pending += 1;
    this.homey.clearTimeout(this.idleTimer);
    const run = this.queue.then(task).finally(() => {
      this.pending -= 1;
      if (this.pending || !scheduleIdle) return;
      this.idleTimer = this.homey.setTimeout(() => {
        this.enqueue(() => this.disconnect(), false).catch(this.error);
      }, IDLE_DISCONNECT_MS);
    });
    this.queue = run.catch(() => null);
    return run;
  }

  async connect() {
    if (this.peripheral && this.peripheral.isConnected) return;
    try {
      if (!this.advertisement) this.advertisement = await this.homey.ble.find(this.getData().id);
      this.log('connecting to peripheral');
      const peripheral = await this.advertisement.connect();
      if (peripheral !== this.peripheral) {
        peripheral.on('disconnect', () => this.log('peripheral disconnected'));
        this.peripheral = peripheral;
      }
      await peripheral.discoverAllServicesAndCharacteristics();
    } catch (error) {
      this.error('connect failed:', error.message);
      await this.disconnect();
      // a new find() next time, in case the advertisement is stale
      this.advertisement = null;
      throw Error(this.homey.__('errors.unreachable'));
    }
  }

  async disconnect() {
    if (!this.peripheral || this.peripheral.state === 'disconnected') return;
    this.log('disconnecting from peripheral');
    await this.peripheral.disconnect().catch((error) => this.error('disconnect failed:', error.message));
  }

  async write(data) {
    await this.connect();
    await this.peripheral.write(this.ds.serviceUuid, this.ds.characteristicUuid, data);
  }

  /**
   * Queues a command. A failed write is retried once on a new connection, because Homey does
   * not always report a lost connection (peripheral.state can stay 'connected').
   * @param {Buffer} data
   */
  send(data) {
    return this.enqueue(async () => {
      try {
        await this.write(data);
      } catch (error) {
        this.log('write failed, reconnecting:', error.message);
        await this.disconnect();
        await this.write(data).catch((retryError) => {
          this.error('write failed:', retryError.message);
          throw Error(this.homey.__('errors.unreachable'));
        });
      }
    });
  }

  onOff(value, source) {
    this.log(`${this.getName()} on/off requested via ${source}: ${value}`);
    return this.send(value ? this.ds.on : this.ds.off);
  }

  dim(value, source) {
    this.log(`${this.getName()} dim requested via ${source}: ${value}`);
    return this.send(this.ds.dimLevel(value));
  }

  dimHueSat(values, source) {
    this.log(`${this.getName()} dim/hue/sat requested via ${source}:`, values);
    const get = (cap, fallback) => values[cap] ?? this.getCapabilityValue(cap) ?? fallback;
    const rgb = hsbToRgb(get('light_hue', 0), get('light_saturation', 1), get('dim', 1));
    return this.send(this.ds.setRgb(rgb));
  }

  async mode(value, source) {
    this.log(`${this.getName()} mode requested via ${source}: ${value}`);
    await this.send(this.ds.mode[value]);
    if (source !== 'app') await this.setCapabilityValue('mode', value).catch(this.error);
  }

  changeMode(args, source) {
    return this.mode(args.mode_dropdown, source);
  }

  changeRandomMode(args, source) {
    const settings = this.getSettings();
    const modes = Object.keys(this.ds.mode).filter((mode) => settings[mode] === true);
    if (!modes.length) throw Error(this.homey.__('errors.noRandomModes'));
    return this.mode(modes[Math.floor(Math.random() * modes.length)], `${source} (random)`);
  }

  registerListeners() {
    this.registerCapabilityListener('onoff', (value) => this.onOff(value, 'app'));
    if (this.ds.setRgb) {
      this.registerMultipleCapabilityListener(['dim', 'light_hue', 'light_saturation'], (values) => this.dimHueSat(values, 'app'), 500);
    } else {
      this.registerCapabilityListener('dim', (value) => this.dim(value, 'app'));
    }
    this.registerCapabilityListener('mode', (value) => this.mode(value, 'app'));
  }

}

module.exports = BLELightDevice;
