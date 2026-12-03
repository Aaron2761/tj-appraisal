/** @type {import('next').NextConfig} */
const pdfFiles = ["./node_modules/pdfkit/**/*", "./node_modules/@react-pdf/**/*", "./node_modules/fontkit/**/*"];

const nextConfig = {
  // Keep the PDF library out of the bundle so it can read its built-in font files (Helvetica) on Vercel.
  serverExternalPackages: ["@react-pdf/renderer", "pdfkit", "fontkit", "linebreak", "png-js"],
  // Make sure those files are shipped with the PDF routes.
  outputFileTracingIncludes: {
    "/api/pdf": pdfFiles,
    "/api/pdf/[id]": pdfFiles,
  },
};
export default nextConfig;
