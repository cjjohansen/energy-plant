#!/usr/bin/env node
// Waits until RabbitMQ accepts a TCP connection on the AMQP address of ConnectionStrings__RabbitMq (emf-qq2tf). The
// API connects to the broker once at start and stops when it cannot, so start.sh runs this first: on Railway the
// rabbitmq service can start later than the energy service.
//
// Usage: node wait-broker.mjs [seconds]   default 180
// Exit: 0 the broker answers, or no ConnectionStrings__RabbitMq is set; 2 it did not answer in time.
import { connect } from "node:net";

const value = process.env.ConnectionStrings__RabbitMq;
if (!value) process.exit(0);
const url = new URL(value);
const host = url.hostname.replace(/^\[|\]$/g, "");
const port = Number(url.port || 5672);
const deadline = Date.now() + Number(process.argv[2] ?? 180) * 1000;

const answers = () => new Promise((resolve) => {
  const socket = connect({ host, port, timeout: 3000 });
  const done = (ok) => { socket.destroy(); resolve(ok); };
  socket.once("connect", () => done(true));
  socket.once("timeout", () => done(false));
  socket.once("error", () => done(false));
});

while (!(await answers())) {
  if (Date.now() > deadline) {
    console.error(`wait-broker: RabbitMQ at ${host}:${port} did not answer`);
    process.exit(2);
  }
  await new Promise((r) => setTimeout(r, 2000));
}
console.log(`wait-broker: RabbitMQ at ${host}:${port} answers`);
