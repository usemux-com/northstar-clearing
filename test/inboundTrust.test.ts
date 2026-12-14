import assert from 'node:assert/strict';
import { isAllowedCallbackIp } from '../src/webhooks/inboundTrust.ts';

assert.equal(
  isAllowedCallbackIp("FEDNOW", "203.0.113.99", { nodeEnv: "test", callbackIpsByRail: {} }),
  true,
);
