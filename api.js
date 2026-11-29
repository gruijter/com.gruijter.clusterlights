'use strict';

module.exports = {
  async getLogs({ homey }) {
    return homey.app.getLogs();
  },
  async deleteLogs({ homey }) {
    return homey.app.deleteLogs();
  },
};
