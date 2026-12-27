import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import express from "express";
import { bootstrap } from "@mercuryworkshop/proxy-bootstrap";

const { routeRequest, routeUpgrade } = await bootstrap({ transport: "epoxy" });
const app = express();

const epoxyClientPath = fileURLToPath(
  new URL("./node_modules/@mercuryworkshop/proxy-bootstrap/dist/.downloads/epoxy-transport/package/dist/index.js", import.meta.url)
);

app.use((req, res, next) => {
  if (req.url === "/clients/epoxy-client.js") {
    readFile(epoxyClientPath)
      .then((content) => {
        res.setHeader("Content-Type", "application/javascript");
        res.end(content);
      })
      .catch(next);
    return;
  }
  if (routeRequest(req, res)) return;
  next();
});
app.use(express.static("."));

const server = http.createServer(app);
server.on("upgrade", routeUpgrade);

const port = Number(process.env.PORT || 3030);
server.listen(port, "0.0.0.0", () => {
  console.log(`Meteor Sky is running at http://localhost:${port}`);
});
