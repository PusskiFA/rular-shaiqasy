const join = (...p) => p.join('/').replace(/\/+/g, '/');
export default { join, dirname: (p) => p.replace(/\/[^/]*$/, '') || '/', basename: (p) => String(p).split(/[/\\]/).pop() };
