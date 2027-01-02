import { glass } from './glass.js?v=fc46382995'
import { bar } from './bar.js?v=567b066e8d'
import { ants } from './ants.js?v=6e096aee8a'
const $ = id => document.getElementById(id)
bar(); glass($('glass'), () => .34); ants();

// ---- whose work the app and this site stand on, as their licences are kept with the app
$('thanks').innerHTML = [
  ['sherpa-onnx', 'Listening and speaking on your computer', 'Apache 2.0', 'https://github.com/k2-fsa/sherpa-onnx'],
  ['Kokoro', 'The voice that reads to you', 'Apache 2.0', 'https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh'],
  ['X-ASR', 'Turns what you say into words', 'Apache 2.0', 'https://github.com/Gilgamesh-J/X-ASR'],
  ['ONNX Runtime', 'Runs the speech models', 'MIT', 'https://github.com/microsoft/onnxruntime'],
  ['lvdou-tts', 'The small Chinese voice', 'MIT', 'https://github.com/di404/lvdou-tts'],
  ['Python', 'What the app is written in', 'PSF', 'https://www.python.org'],
  ['jieba', 'Chinese words for the pinyin keyboard', 'MIT', 'https://github.com/fxsjy/jieba'],
  ['pinyin-data', 'How each character is read', 'MIT', 'https://github.com/mozillazg/pinyin-data'],
  ['Qwen2.5', 'Text to learn which word follows which', 'Apache 2.0', 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct'],
  ['three.js', 'Scenes in three dimensions', 'MIT', 'https://github.com/mrdoob/three.js'],
  ['p5.js', 'Sketches and drawings', 'LGPL 2.1', 'https://github.com/processing/p5.js'],
  ['affectUI', 'Small movements of the interface', 'MIT', 'https://github.com/flohoeller/affectui'],
  ['CLI-Anything', 'The list of programs agents can use', 'Apache 2.0', 'https://github.com/HKUDS/CLI-Anything'],
  ['public-apis', 'The list of open data sources', 'MIT', 'https://github.com/public-apis/public-apis'],
  ['domain-list-community', 'Which sites are at home in China', 'MIT', 'https://github.com/v2fly/domain-list-community'],
  ['Lobe Icons', 'The marks of the agents', 'MIT', 'https://github.com/lobehub/lobe-icons'],
  ['circle-flags', 'The flags of the VPN', 'MIT', 'https://github.com/HatScripts/circle-flags'],
  ['Octicons', 'The mark of GitHub', 'MIT', 'https://github.com/primer/octicons'],
].map(([n, what, by, to]) => `<li><a href="${to}"><b>${n}</b><small>${by}</small><span>${what}</span></a></li>`).join('')
