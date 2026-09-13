// Local audit ingress only. No certificate is installed in the OS trust store.
import https from "node:https";
import http from "node:http";
import { readFileSync } from "node:fs";
https
  .createServer(
    {
      cert: readFileSync("test-results/audit-cert.pem"),
      key: readFileSync("test-results/audit-key.pem"),
    },
    (req, res) => {
      const upstream = http.request(
        {
          hostname: "127.0.0.1",
          port: 3100,
          path: req.url,
          method: req.method,
          headers: { ...req.headers, host: "localhost:3100" },
        },
        (reply) => {
          res.writeHead(reply.statusCode, reply.headers);
          reply.pipe(res);
        },
      );
      upstream.on("error", () => {
        res.writeHead(502);
        res.end("Audit upstream unavailable");
      });
      req.pipe(upstream);
    },
  )
  .listen(3143, "127.0.0.1", () =>
    console.log("Audit-only TLS ingress: https://localhost:3143"),
  );
