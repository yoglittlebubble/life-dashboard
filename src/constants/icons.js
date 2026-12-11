/**
 * 精选图标映射（lucide-vue-next 1.0.0）。
 *
 * 两个约束：
 *  1. 主入口一次性导出全部 5849 个图标，直接 import 会把整个图标库打进包里；
 *     因此这里用子路径 default 导入，只打包用到的图标。
 *  2. v1.0.0 的文件命名与旧版不同（house / ellipsis / lock-open / chart-pie …），
 *     这里的 file 字段是真实文件名，key 是存储在爱好 icon 字段里的名字。
 *
 * 存储中未知的图标名一律回退到 emoji（见 components/ui/IconTile.vue）。
 */
import Plane from 'lucide-vue-next/dist/esm/icons/plane.js'
import Film from 'lucide-vue-next/dist/esm/icons/film.js'
import Bot from 'lucide-vue-next/dist/esm/icons/bot.js'
import Box from 'lucide-vue-next/dist/esm/icons/box.js'
import Code from 'lucide-vue-next/dist/esm/icons/code.js'
import CodeXml from 'lucide-vue-next/dist/esm/icons/code-xml.js'
import Server from 'lucide-vue-next/dist/esm/icons/server.js'
import Globe from 'lucide-vue-next/dist/esm/icons/globe.js'
import Earth from 'lucide-vue-next/dist/esm/icons/earth.js'
import Camera from 'lucide-vue-next/dist/esm/icons/camera.js'
import Brush from 'lucide-vue-next/dist/esm/icons/brush.js'
import Paintbrush from 'lucide-vue-next/dist/esm/icons/paintbrush.js'
import PenLine from 'lucide-vue-next/dist/esm/icons/pen-line.js'
import PenTool from 'lucide-vue-next/dist/esm/icons/pen-tool.js'
import Music from 'lucide-vue-next/dist/esm/icons/music.js'
import Guitar from 'lucide-vue-next/dist/esm/icons/guitar.js'
import Piano from 'lucide-vue-next/dist/esm/icons/piano.js'
import Drum from 'lucide-vue-next/dist/esm/icons/drum.js'
import Mic from 'lucide-vue-next/dist/esm/icons/mic.js'
import Headphones from 'lucide-vue-next/dist/esm/icons/headphones.js'
import Hammer from 'lucide-vue-next/dist/esm/icons/hammer.js'
import Wrench from 'lucide-vue-next/dist/esm/icons/wrench.js'
import BookOpen from 'lucide-vue-next/dist/esm/icons/book-open.js'
import Languages from 'lucide-vue-next/dist/esm/icons/languages.js'
import Sigma from 'lucide-vue-next/dist/esm/icons/sigma.js'
import FlaskConical from 'lucide-vue-next/dist/esm/icons/flask-conical.js'
import Notebook from 'lucide-vue-next/dist/esm/icons/notebook.js'
import Footprints from 'lucide-vue-next/dist/esm/icons/footprints.js'
import Dumbbell from 'lucide-vue-next/dist/esm/icons/dumbbell.js'
import Bike from 'lucide-vue-next/dist/esm/icons/bike.js'
import Waves from 'lucide-vue-next/dist/esm/icons/waves.js'
import Mountain from 'lucide-vue-next/dist/esm/icons/mountain.js'
import Dribbble from 'lucide-vue-next/dist/esm/icons/dribbble.js'
import Accessibility from 'lucide-vue-next/dist/esm/icons/accessibility.js'
import Tent from 'lucide-vue-next/dist/esm/icons/tent.js'
import Utensils from 'lucide-vue-next/dist/esm/icons/utensils.js'
import Coffee from 'lucide-vue-next/dist/esm/icons/coffee.js'
import Bed from 'lucide-vue-next/dist/esm/icons/bed.js'
import House from 'lucide-vue-next/dist/esm/icons/house.js'
import Sprout from 'lucide-vue-next/dist/esm/icons/sprout.js'
import Dog from 'lucide-vue-next/dist/esm/icons/dog.js'
import ShoppingBag from 'lucide-vue-next/dist/esm/icons/shopping-bag.js'
import Gamepad2 from 'lucide-vue-next/dist/esm/icons/gamepad-2.js'
import Tv from 'lucide-vue-next/dist/esm/icons/tv.js'
import Sparkles from 'lucide-vue-next/dist/esm/icons/sparkles.js'
import Dice5 from 'lucide-vue-next/dist/esm/icons/dice-5.js'
import Compass from 'lucide-vue-next/dist/esm/icons/compass.js'
import Puzzle from 'lucide-vue-next/dist/esm/icons/puzzle.js'
import Atom from 'lucide-vue-next/dist/esm/icons/atom.js'
import Brain from 'lucide-vue-next/dist/esm/icons/brain.js'
import Rocket from 'lucide-vue-next/dist/esm/icons/rocket.js'
import Microscope from 'lucide-vue-next/dist/esm/icons/microscope.js'
import Telescope from 'lucide-vue-next/dist/esm/icons/telescope.js'
import Terminal from 'lucide-vue-next/dist/esm/icons/terminal.js'
import Database from 'lucide-vue-next/dist/esm/icons/database.js'
import Cloud from 'lucide-vue-next/dist/esm/icons/cloud.js'
import Cpu from 'lucide-vue-next/dist/esm/icons/cpu.js'
import CircuitBoard from 'lucide-vue-next/dist/esm/icons/circuit-board.js'
import Smartphone from 'lucide-vue-next/dist/esm/icons/smartphone.js'
import Laptop from 'lucide-vue-next/dist/esm/icons/laptop.js'
import Keyboard from 'lucide-vue-next/dist/esm/icons/keyboard.js'
import Joystick from 'lucide-vue-next/dist/esm/icons/joystick.js'
import Clapperboard from 'lucide-vue-next/dist/esm/icons/clapperboard.js'
import Aperture from 'lucide-vue-next/dist/esm/icons/aperture.js'
import Frame from 'lucide-vue-next/dist/esm/icons/frame.js'
import Shapes from 'lucide-vue-next/dist/esm/icons/shapes.js'
import DraftingCompass from 'lucide-vue-next/dist/esm/icons/drafting-compass.js'
import Ruler from 'lucide-vue-next/dist/esm/icons/ruler.js'
import Scissors from 'lucide-vue-next/dist/esm/icons/scissors.js'
import Pipette from 'lucide-vue-next/dist/esm/icons/pipette.js'
import Highlighter from 'lucide-vue-next/dist/esm/icons/highlighter.js'
import Feather from 'lucide-vue-next/dist/esm/icons/feather.js'
import Flower2 from 'lucide-vue-next/dist/esm/icons/flower-2.js'
import Trees from 'lucide-vue-next/dist/esm/icons/trees.js'
import Fish from 'lucide-vue-next/dist/esm/icons/fish.js'
import Anchor from 'lucide-vue-next/dist/esm/icons/anchor.js'
import Ship from 'lucide-vue-next/dist/esm/icons/ship.js'
import Car from 'lucide-vue-next/dist/esm/icons/car.js'
import TrainFront from 'lucide-vue-next/dist/esm/icons/train-front.js'
import PlaneTakeoff from 'lucide-vue-next/dist/esm/icons/plane-takeoff.js'
import MapPin from 'lucide-vue-next/dist/esm/icons/map-pin.js'
import Navigation from 'lucide-vue-next/dist/esm/icons/navigation.js'
import Pizza from 'lucide-vue-next/dist/esm/icons/pizza.js'
import Cake from 'lucide-vue-next/dist/esm/icons/cake.js'
import IceCreamCone from 'lucide-vue-next/dist/esm/icons/ice-cream-cone.js'
import Beer from 'lucide-vue-next/dist/esm/icons/beer.js'
import Wine from 'lucide-vue-next/dist/esm/icons/wine.js'
import ChefHat from 'lucide-vue-next/dist/esm/icons/chef-hat.js'
import CupSoda from 'lucide-vue-next/dist/esm/icons/cup-soda.js'
import Salad from 'lucide-vue-next/dist/esm/icons/salad.js'
import Heart from 'lucide-vue-next/dist/esm/icons/heart.js'
import Star from 'lucide-vue-next/dist/esm/icons/star.js'
import Crown from 'lucide-vue-next/dist/esm/icons/crown.js'
import Gem from 'lucide-vue-next/dist/esm/icons/gem.js'
import Trophy from 'lucide-vue-next/dist/esm/icons/trophy.js'
import Medal from 'lucide-vue-next/dist/esm/icons/medal.js'
import Target from 'lucide-vue-next/dist/esm/icons/target.js'
import Flag from 'lucide-vue-next/dist/esm/icons/flag.js'
import Timer from 'lucide-vue-next/dist/esm/icons/timer.js'
import AlarmClock from 'lucide-vue-next/dist/esm/icons/alarm-clock.js'
import Hourglass from 'lucide-vue-next/dist/esm/icons/hourglass.js'
import Calendar from 'lucide-vue-next/dist/esm/icons/calendar.js'
import Clock from 'lucide-vue-next/dist/esm/icons/clock.js'
import Flame from 'lucide-vue-next/dist/esm/icons/flame.js'
import Zap from 'lucide-vue-next/dist/esm/icons/zap.js'
import Lightbulb from 'lucide-vue-next/dist/esm/icons/lightbulb.js'
import Bird from 'lucide-vue-next/dist/esm/icons/bird.js'
import Cat from 'lucide-vue-next/dist/esm/icons/cat.js'
import Rabbit from 'lucide-vue-next/dist/esm/icons/rabbit.js'
import Squirrel from 'lucide-vue-next/dist/esm/icons/squirrel.js'
import Turtle from 'lucide-vue-next/dist/esm/icons/turtle.js'
import Snail from 'lucide-vue-next/dist/esm/icons/snail.js'
import Bug from 'lucide-vue-next/dist/esm/icons/bug.js'
import Shield from 'lucide-vue-next/dist/esm/icons/shield.js'
import Lock from 'lucide-vue-next/dist/esm/icons/lock.js'
import Key from 'lucide-vue-next/dist/esm/icons/key.js'
import Wifi from 'lucide-vue-next/dist/esm/icons/wifi.js'
import Usb from 'lucide-vue-next/dist/esm/icons/usb.js'
import HardDrive from 'lucide-vue-next/dist/esm/icons/hard-drive.js'
import Router from 'lucide-vue-next/dist/esm/icons/router.js'
import Cable from 'lucide-vue-next/dist/esm/icons/cable.js'
import Magnet from 'lucide-vue-next/dist/esm/icons/magnet.js'
import Battery from 'lucide-vue-next/dist/esm/icons/battery.js'
import Plug from 'lucide-vue-next/dist/esm/icons/plug.js'
import TestTube from 'lucide-vue-next/dist/esm/icons/test-tube.js'
import Beaker from 'lucide-vue-next/dist/esm/icons/beaker.js'
import Satellite from 'lucide-vue-next/dist/esm/icons/satellite.js'
import Radio from 'lucide-vue-next/dist/esm/icons/radio.js'
import Speaker from 'lucide-vue-next/dist/esm/icons/speaker.js'
import Video from 'lucide-vue-next/dist/esm/icons/video.js'
import Disc from 'lucide-vue-next/dist/esm/icons/disc.js'
import Library from 'lucide-vue-next/dist/esm/icons/library.js'
import Newspaper from 'lucide-vue-next/dist/esm/icons/newspaper.js'
import FileText from 'lucide-vue-next/dist/esm/icons/file-text.js'
import Folder from 'lucide-vue-next/dist/esm/icons/folder.js'
import GraduationCap from 'lucide-vue-next/dist/esm/icons/graduation-cap.js'
import School from 'lucide-vue-next/dist/esm/icons/school.js'
import Calculator from 'lucide-vue-next/dist/esm/icons/calculator.js'
import Layers from 'lucide-vue-next/dist/esm/icons/layers.js'
import Package from 'lucide-vue-next/dist/esm/icons/package.js'
import Gift from 'lucide-vue-next/dist/esm/icons/gift.js'
import Store from 'lucide-vue-next/dist/esm/icons/store.js'
import Wallet from 'lucide-vue-next/dist/esm/icons/wallet.js'
import Coins from 'lucide-vue-next/dist/esm/icons/coins.js'
import CreditCard from 'lucide-vue-next/dist/esm/icons/credit-card.js'
import Shirt from 'lucide-vue-next/dist/esm/icons/shirt.js'
import Watch from 'lucide-vue-next/dist/esm/icons/watch.js'
import Glasses from 'lucide-vue-next/dist/esm/icons/glasses.js'
import Bath from 'lucide-vue-next/dist/esm/icons/bath.js'
import Sofa from 'lucide-vue-next/dist/esm/icons/sofa.js'
import Lamp from 'lucide-vue-next/dist/esm/icons/lamp.js'
import Fan from 'lucide-vue-next/dist/esm/icons/fan.js'
import Thermometer from 'lucide-vue-next/dist/esm/icons/thermometer.js'
import Sun from 'lucide-vue-next/dist/esm/icons/sun.js'
import Moon from 'lucide-vue-next/dist/esm/icons/moon.js'
import Monitor from 'lucide-vue-next/dist/esm/icons/monitor.js'
import Droplet from 'lucide-vue-next/dist/esm/icons/droplet.js'
import Snowflake from 'lucide-vue-next/dist/esm/icons/snowflake.js'
import Wind from 'lucide-vue-next/dist/esm/icons/wind.js'
import Leaf from 'lucide-vue-next/dist/esm/icons/leaf.js'
import Wheat from 'lucide-vue-next/dist/esm/icons/wheat.js'
import Carrot from 'lucide-vue-next/dist/esm/icons/carrot.js'
import Apple from 'lucide-vue-next/dist/esm/icons/apple.js'
import Cherry from 'lucide-vue-next/dist/esm/icons/cherry.js'
import Grape from 'lucide-vue-next/dist/esm/icons/grape.js'
import Popcorn from 'lucide-vue-next/dist/esm/icons/popcorn.js'
import Cookie from 'lucide-vue-next/dist/esm/icons/cookie.js'
import Candy from 'lucide-vue-next/dist/esm/icons/candy.js'
import Croissant from 'lucide-vue-next/dist/esm/icons/croissant.js'
import Sandwich from 'lucide-vue-next/dist/esm/icons/sandwich.js'
import Soup from 'lucide-vue-next/dist/esm/icons/soup.js'
import Beef from 'lucide-vue-next/dist/esm/icons/beef.js'
import Egg from 'lucide-vue-next/dist/esm/icons/egg.js'
import Milk from 'lucide-vue-next/dist/esm/icons/milk.js'
import GlassWater from 'lucide-vue-next/dist/esm/icons/glass-water.js'
import Martini from 'lucide-vue-next/dist/esm/icons/martini.js'
import CookingPot from 'lucide-vue-next/dist/esm/icons/cooking-pot.js'
import Refrigerator from 'lucide-vue-next/dist/esm/icons/refrigerator.js'
import Microwave from 'lucide-vue-next/dist/esm/icons/microwave.js'
import Drumstick from 'lucide-vue-next/dist/esm/icons/drumstick.js'
import Shell from 'lucide-vue-next/dist/esm/icons/shell.js'
import Shrimp from 'lucide-vue-next/dist/esm/icons/shrimp.js'
import Panda from 'lucide-vue-next/dist/esm/icons/panda.js'
import Ghost from 'lucide-vue-next/dist/esm/icons/ghost.js'
import Skull from 'lucide-vue-next/dist/esm/icons/skull.js'
import Sword from 'lucide-vue-next/dist/esm/icons/sword.js'
import Swords from 'lucide-vue-next/dist/esm/icons/swords.js'
import Blocks from 'lucide-vue-next/dist/esm/icons/blocks.js'
import Boxes from 'lucide-vue-next/dist/esm/icons/boxes.js'
import Component from 'lucide-vue-next/dist/esm/icons/component.js'
import ChessKnight from 'lucide-vue-next/dist/esm/icons/chess-knight.js'

/** key = 存储名；value = 组件 */
export const ICONS = {
  Plane, Film, Bot, Box, Code, CodeXml, Server, Globe, Earth, Camera,
  Brush, Paintbrush, PenLine, PenTool, Music, Guitar, Piano, Drum, Mic, Headphones,
  Hammer, Wrench, BookOpen, Languages, Sigma, FlaskConical, Notebook, Footprints,
  Dumbbell, Bike, Waves, Mountain, Dribbble, Accessibility, Tent,
  Utensils, Coffee, Bed, House, Sprout, Dog, ShoppingBag,
  Gamepad2, Tv, Sparkles, Dice5, Compass, Puzzle, Atom, Brain, Rocket,
  Microscope, Telescope, Terminal, Database, Cloud, Cpu, CircuitBoard,
  Smartphone, Laptop, Keyboard, Joystick, Clapperboard, Aperture, Frame,
  Shapes, DraftingCompass, Ruler, Scissors, Pipette, Highlighter, Feather,
  Flower2, Trees, Fish, Anchor, Ship, Car, TrainFront, PlaneTakeoff,
  MapPin, Navigation, Pizza, Cake, IceCreamCone, Beer, Wine, ChefHat,
  CupSoda, Salad, Heart, Star, Crown, Gem, Trophy, Medal, Target, Flag,
  Timer, AlarmClock, Hourglass, Calendar, Clock, Flame, Zap, Lightbulb,
  Bird, Cat, Rabbit, Squirrel, Turtle, Snail, Bug, Shield, Lock, Key,
  Wifi, Usb, HardDrive, Router, Cable, Magnet, Battery, Plug,
  TestTube, Beaker, Satellite, Radio, Speaker, Video, Disc,
  Library, Newspaper, FileText, Folder, GraduationCap, School, Calculator,
  Layers, Package, Gift, Store, Wallet, Coins, CreditCard,
  Shirt, Watch, Glasses, Bath, Sofa, Lamp, Fan, Thermometer,
  Sun, Moon, Monitor, Droplet, Snowflake, Wind, Leaf, Wheat,
  Carrot, Apple, Cherry, Grape, Popcorn, Cookie, Candy, Croissant,
  Sandwich, Soup, Beef, Egg, Milk, GlassWater, Martini, CookingPot,
  Refrigerator, Microwave, Drumstick, Shell, Shrimp, Panda,
  Ghost, Skull, Sword, Swords, Blocks, Boxes, Component, ChessKnight,
}

/** 图标分组（图标选择器用） */
export const ICON_GROUPS = [
  { label: '技术与创作', names: ['Code', 'CodeXml', 'Terminal', 'Server', 'Database', 'Cloud', 'Cpu', 'CircuitBoard', 'Bot', 'Atom', 'Rocket', 'Microscope', 'Telescope', 'FlaskConical', 'TestTube', 'Beaker', 'Smartphone', 'Laptop', 'Keyboard', 'Joystick', 'Box', 'Blocks', 'Boxes', 'Component', 'Layers', 'Package', 'Hammer', 'Wrench', 'Ruler', 'DraftingCompass', 'Shapes', 'Frame', 'Brush', 'Paintbrush', 'PenTool', 'PenLine', 'Pipette', 'Highlighter', 'Feather', 'Scissors', 'Aperture', 'Camera', 'Clapperboard', 'Video', 'Film'] },
  { label: '音乐与声音', names: ['Music', 'Guitar', 'Piano', 'Drum', 'Mic', 'Headphones', 'Speaker', 'Radio', 'Disc'] },
  { label: '运动与户外', names: ['Footprints', 'Dumbbell', 'Bike', 'Waves', 'Mountain', 'Dribbble', 'Accessibility', 'Tent', 'Compass', 'Navigation', 'MapPin', 'Anchor', 'Ship', 'Car', 'TrainFront', 'PlaneTakeoff', 'Fish', 'Trees', 'Leaf', 'Sun', 'Moon', 'Droplet', 'Snowflake', 'Wind'] },
  { label: '学习与思考', names: ['BookOpen', 'Notebook', 'Library', 'Newspaper', 'FileText', 'Folder', 'Languages', 'Sigma', 'GraduationCap', 'School', 'Calculator', 'Brain', 'Lightbulb', 'Puzzle', 'ChessKnight', 'Globe', 'Earth'] },
  { label: '生活与饮食', names: ['Utensils', 'Coffee', 'ChefHat', 'CookingPot', 'Pizza', 'Cake', 'IceCreamCone', 'Beer', 'Wine', 'Martini', 'CupSoda', 'GlassWater', 'Milk', 'Salad', 'Soup', 'Beef', 'Egg', 'Drumstick', 'Sandwich', 'Croissant', 'Cookie', 'Candy', 'Popcorn', 'Apple', 'Cherry', 'Grape', 'Carrot', 'Wheat', 'Bed', 'Sofa', 'Lamp', 'Bath', 'Shirt', 'Watch', 'Glasses', 'House', 'Fan', 'Thermometer', 'Store', 'ShoppingBag', 'Wallet', 'Coins', 'CreditCard', 'Gift'] },
  { label: '娱乐与灵感', names: ['Gamepad2', 'Tv', 'Sparkles', 'Dice5', 'Ghost', 'Skull', 'Sword', 'Swords', 'Flame', 'Zap', 'Star', 'Heart', 'Crown', 'Gem', 'Trophy', 'Medal', 'Target', 'Flag', 'Timer', 'AlarmClock', 'Hourglass', 'Calendar', 'Clock', 'Bird', 'Cat', 'Dog', 'Rabbit', 'Squirrel', 'Turtle', 'Snail', 'Panda', 'Bug', 'Shield', 'Lock', 'Key', 'Wifi', 'Usb', 'HardDrive', 'Router', 'Cable', 'Magnet', 'Battery', 'Plug', 'Satellite', 'Sprout', 'Flower2'] },
]

/** 所有可选图标名（去重） */
export const ICON_NAMES = [...new Set(ICON_GROUPS.flatMap((g) => g.names))].filter((n) => n in ICONS)

/** 存储名 -> 组件；未知返回 null（由调用方回退到 emoji） */
export function getIcon(name) {
  return Object.prototype.hasOwnProperty.call(ICONS, name) ? ICONS[name] : null
}

/** 搜索：按名字大小写不敏感匹配 */
export function searchIcons(query) {
  const q = String(query ?? '').trim().toLowerCase()
  if (!q) return ICON_NAMES
  return ICON_NAMES.filter((n) => n.toLowerCase().includes(q))
}
