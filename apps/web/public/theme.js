(() => {
  let choice = 'light';
  try {
    choice = JSON.parse(localStorage.getItem('kiiro:theme') ?? '{}').state?.choice ?? 'light';
  } catch {}
  const dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
})();
