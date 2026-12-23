/** Node 22 and older cannot parse `import source`. */
export default async () => {
  let { default: load } = await import("./decode.source.js").catch(
    () => import("./decode.file.js"),
  );
  return load();
};
