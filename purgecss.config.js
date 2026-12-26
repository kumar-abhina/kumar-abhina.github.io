module.exports = {
  content: ["_site/**/*.html", "_site/**/*.js"],
  css: ["_site/assets/css/*.css"],
  output: "_site/assets/css/",
  // MathJax adds these elements in the browser, so they are not in the HTML files.
  safelist: { greedy: [/mjx-container/] },
  skippedContentGlobs: ["_site/assets/**/*.html"],
};
