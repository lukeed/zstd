/** Node 22 and older cannot parse `import source`. */
export default async () => {
  let { default: load } = await import("./encode.source.js").catch(
    () => import("./encode.file.js"),
  );
  return load();
};
