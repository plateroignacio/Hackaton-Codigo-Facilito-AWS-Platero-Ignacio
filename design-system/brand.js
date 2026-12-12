(() => {
  const brandName = 'NUVARKIS';
  document.querySelectorAll('[data-brand-name]').forEach(node => {
    node.textContent = brandName;
  });
})();
