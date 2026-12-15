/** Static export, because this becomes the real DROOOLY site and that site is
 *  served as flat files. `out/` is the deployable. */
const nextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
};
export default nextConfig;
