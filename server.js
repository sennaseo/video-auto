import { createServer } from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const root = process.cwd();
const port = Number(process.env.PORT || 4173);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

const server = createServer((request, response) => {
  const requestedPath = decodeURIComponent(new URL(request.url, `http://${request.headers.host}`).pathname);
  const filePath = requestedPath === "/" ? "/index.html" : requestedPath;
  const safePath = normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const absolutePath = join(root, safePath);

  if (!existsSync(absolutePath) && !extname(safePath)) {
    response.writeHead(200, { "content-type": contentTypes[".html"] });
    createReadStream(join(root, "index.html")).pipe(response);
    return;
  }

  if (!existsSync(absolutePath)) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": contentTypes[extname(absolutePath)] || "application/octet-stream"
  });
  createReadStream(absolutePath).pipe(response);
});

server.listen(port, () => {
  console.log(`식비핏 dev server: http://localhost:${port}`);
});
