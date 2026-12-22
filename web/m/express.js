export default function express() {
  return { use() {}, get() {}, post: (route, ...fns) => { window.__host.posts[route] = fns[fns.length - 1]; } };
}
express.static = () => null;
express.raw = () => null;
