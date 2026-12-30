// The interface on a public page. A web page can't start programs on your computer, so practice agents work here, and a
// plain link leads to the ANTOPIA that runs on this computer, where agents do the work for real.
document.body.append(Object.assign(document.createElement('a'), { id: 'mine', textContent: 'My computer', href: 'http://localhost:4680/', target: '_blank', rel: 'noopener',
  title: 'Practice agents work on this page. This opens the ANTOPIA running on your computer, with your real agents.' }))
