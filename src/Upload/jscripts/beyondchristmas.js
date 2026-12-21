/* Beyond Christmas for MyBB, by Beyondchat Team */
(function () {
	'use strict';
	var doc = document;

	function each(list, fn) { Array.prototype.forEach.call(list, fn); }
	function ready(fn) { if (doc.readyState !== 'loading') { fn(); } else { doc.addEventListener('DOMContentLoaded', fn); } }

	/* ---- snow: one canvas over the page, with an on/off switch that is remembered ---- */
	function snow() {
		var KEY = 'beyondchristmas-snow', button = doc.querySelector('.bc-snow-toggle:not(.bc-dark-toggle)'), saved = null;
		try { saved = localStorage.getItem(KEY); } catch (err) {}
		/* people who turned on their browser's data saver start without snow and can switch it on */
		var on = saved ? saved === 'on' : !(navigator.connection && navigator.connection.saveData);
		var canvas = null, ctx = null, flakes = [], frame = 0, last = 0, w = 0, h = 0, mx = -999, my = -999;

		function flake(anywhere) {
			var depth = Math.random();
			return { x: Math.random() * w, y: anywhere ? Math.random() * h : -8, r: 0.8 + depth * 2.2, v: 18 + depth * 34, sway: 6 + Math.random() * 18, phase: Math.random() * 6.283, push: 0 };
		}
		function size() {
			var ratio = Math.min(window.devicePixelRatio || 1, 2);
			w = window.innerWidth; h = window.innerHeight;
			canvas.width = w * ratio; canvas.height = h * ratio;
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			var count = Math.min(w < 700 ? 40 : 110, Math.round(w * h / 13000));
			while (flakes.length < count) { flakes.push(flake(true)); }
			flakes.length = count;
		}
		function draw(now) {
			var dt = Math.min((now - (last || now)) / 1000, 0.05);
			last = now;
			ctx.clearRect(0, 0, w, h);
			/* a pale blue-white reads as snow on the red cards and on the cream page alike */
			ctx.fillStyle = '#d6e4f4';
			flakes.forEach(function (f, i) {
				f.y += f.v * dt; f.phase += dt;
				if (f.y > h + 8) { flakes[i] = f = flake(false); }
				var px = f.x + Math.sin(f.phase) * f.sway + f.push, dx = px - mx, dy = f.y - my, d2 = dx * dx + dy * dy;
				/* a flake near the pointer is blown sideways, then settles back into its fall */
				if (d2 < 9600 && d2 > 1) { f.push += dx / Math.sqrt(d2) * (1 - d2 / 9600) * 260 * dt; }
				f.push *= 1 - Math.min(1, dt * 1.2);
				ctx.globalAlpha = 0.45 + f.r / 6;
				ctx.beginPath();
				ctx.arc(px, f.y, f.r, 0, 6.283);
				ctx.fill();
			});
			frame = requestAnimationFrame(draw);
		}
		function start() {
			if (!canvas) {
				canvas = doc.createElement('canvas');
				canvas.className = 'bc-snow';
				canvas.setAttribute('aria-hidden', 'true');
				ctx = canvas.getContext('2d');
				if (!ctx) { canvas = null; return; }
				window.addEventListener('resize', function () { if (on) { size(); } });
			}
			doc.body.appendChild(canvas);
			size();
			last = 0;
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(draw);
		}
		function stop() {
			cancelAnimationFrame(frame);
			if (canvas && canvas.parentNode) { canvas.parentNode.removeChild(canvas); }
		}
		if (button) {
			button.hidden = false;
			button.setAttribute('aria-pressed', String(on));
			button.addEventListener('click', function () {
				on = !on;
				button.setAttribute('aria-pressed', String(on));
				try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (err) {}
				if (on) { start(); } else { stop(); }
			});
		}
		window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
		doc.documentElement.addEventListener('pointerleave', function () { mx = my = -999; });
		if (on) { start(); }
	}

	/* ---- the welcome: greeting, the board's numbers on tags, a countdown, and the latest posts in the presents ---- */
	function hero() {
		var box = doc.getElementById('bc-hero');
		if (!box) { return; }

		var sub = box.querySelector('.bc-sub'), who = doc.querySelector('#panel .upper .welcome a'), register = box.querySelector('.bc-guest');
		var signup = doc.querySelector('#panel a.register');
		if (who && !doc.querySelector('#panel a.login')) {
			sub.textContent = sub.getAttribute('data-member') + who.textContent.trim();
		} else {
			sub.textContent = sub.getAttribute('data-guest');
			if (register && signup) { register.href = signup.href; register.hidden = false; }
		}

		var hand = box.querySelector('.bc-hand');
		if (hand) {
			var words = hand.getAttribute('data-words').split('|'), turn = 0;
			setInterval(function () {
				hand.classList.add('bc-fade');
				setTimeout(function () { turn = (turn + 1) % words.length; hand.textContent = words[turn]; hand.classList.remove('bc-fade'); }, 350);
			}, 5000);
		}

		var data = doc.getElementById('bc-data'), tags = box.querySelector('.bc-tags');
		if (data && tags) {
			[['threads', 'topics'], ['posts', 'posts'], ['users', 'members'], ['online', 'online']].forEach(function (t) {
				var n = parseInt(data.getAttribute('data-' + t[0]), 10);
				if (isNaN(n)) { return; }
				var li = doc.createElement('li'), b = doc.createElement('b'), s = doc.createElement('span');
				b.textContent = n.toLocaleString(); s.textContent = t[1];
				li.appendChild(b); li.appendChild(s); tags.appendChild(li);
			});
			tags.hidden = !tags.children.length;
		}

		var count = box.querySelector('.bc-count');
		if (count) {
			var title = count.querySelector('.bc-count-title'), list = count.querySelector('ol'), units = {};
			each(count.querySelectorAll('[data-unit]'), function (el) { units[el.getAttribute('data-unit')] = el; });
			var tick = function () {
				var now = new Date(), month = now.getMonth(), day = now.getDate();
				var greeting = month === 11 && day >= 25 ? (day <= 26 ? 'merry' : 'newyear') : (month === 0 && day === 1 ? 'newyear' : '');
				title.textContent = count.getAttribute('data-' + (greeting || 'lead'));
				list.hidden = !!greeting;
				if (greeting) { return; }
				var left = Math.max(0, Math.floor((new Date(now.getFullYear(), 11, 25) - now) / 1000));
				units.d.textContent = Math.floor(left / 86400);
				units.h.textContent = Math.floor(left / 3600) % 24;
				units.m.textContent = Math.floor(left / 60) % 60;
				units.s.textContent = left % 60;
			};
			tick();
			count.hidden = false;
			setInterval(tick, 1000);
		}

		var gifts = box.querySelectorAll('.bc-gifts a'), posts = [];
		each(doc.querySelectorAll('.bc-last[data-time]'), function (cell) {
			var at = parseInt(cell.getAttribute('data-time'), 10), links = cell.querySelectorAll('a');
			if (!at || !links.length) { return; }
			var by = links.length > 1 ? links[links.length - 1].textContent.trim() : '';
			posts.push({ at: at, href: links[0].href, title: (links[0].getAttribute('title') || links[0].textContent).trim(), by: by });
		});
		posts.sort(function (a, b) { return b.at - a.at; });
		var seen = {}, repeats = [];
		posts = posts.filter(function (p) { if (seen[p.by]) { repeats.push(p); return false; } seen[p.by] = true; return true; }).concat(repeats);
		each(gifts, function (a, i) {
			var post = posts[i];
			if (!post) { return; }
			a.href = post.href;
			a.querySelector('span').textContent = post.by;
			a.querySelector('em').textContent = post.title;
			a.setAttribute('aria-label', post.title + (post.by ? ', ' + post.by : ''));
		});
	}

	/* ---- a candy cane that fills as you read ---- */
	function scrolling() {
		var candy = doc.createElement('div'), waiting = false;
		candy.className = 'bc-candy';
		candy.setAttribute('aria-hidden', 'true');
		doc.body.appendChild(candy);
		var up = doc.createElement("a"), back = doc.querySelector("#footer a[href=\"#top\"]");
		up.className = "bc-up";
		up.href = "#top";
		up.setAttribute("aria-label", back ? back.textContent.trim() : "Top");
		up.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); });
		doc.body.appendChild(up);
		function paint() {
			var max = doc.documentElement.scrollHeight - window.innerHeight;
			waiting = false;
			candy.style.width = (max > 0 ? Math.min(100, window.pageYOffset / max * 100) : 0) + '%';
			up.classList.toggle("on", window.pageYOffset > 500);
		}
		window.addEventListener('scroll', function () { if (!waiting) { waiting = true; requestAnimationFrame(paint); } }, { passive: true });
		paint();
	}

	/* ---- a bar that runs along the top while the next page loads ----
	   Only real page loads count; AJAX actions, downloads, anchors and new tabs are skipped. */
	function progress() {
		var bar = doc.createElement('div'), timer = null;
		bar.className = 'bc-bar';
		bar.setAttribute('aria-hidden', 'true');
		doc.body.appendChild(bar);
		function stop() { clearTimeout(timer); bar.classList.remove('on'); }
		function start() { bar.classList.add('on'); clearTimeout(timer); timer = setTimeout(stop, 12000); }
		window.addEventListener('pageshow', stop);
		doc.addEventListener('click', function (e) {
			var a = e.target.closest && e.target.closest('a[href]');
			if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) { return; }
			var h = a.getAttribute('href');
			if (!h || h.charAt(0) === '#' || !/^https?:$/.test(a.protocol) || a.host !== location.host) { return; }
			if (/(^|\/)(attachment\.php|misc\.php\?action=syndication)/.test(h) || /^javascript:/i.test(h)) { return; }
			if (a.pathname === location.pathname && a.search === location.search && a.hash) { return; }
			/* MyBB's own scripts cancel the click when they handle it by AJAX */
			setTimeout(function () { if (!e.defaultPrevented) { start(); } }, 0);
		});
		doc.addEventListener('submit', function (e) {
			if (e.target.target === '_blank') { return; }
			setTimeout(function () { if (!e.defaultPrevented) { start(); } }, 0);
		});
	}

	/* ---- readable colours ----
	   Pale group colours and [color=yellow] text vanish on a light card. Any inline colour
	   under 4.5:1 contrast is mixed towards black until it passes. */
	function parse(s) {
		var m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(s || '');
		return m ? [+m[1], +m[2], +m[3]] : null;
	}
	function lum(c) {
		var a = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
		return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
	}
	function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
	var PANEL = [247, 240, 225];
	function darker(c) {
		var k = 0, out = c;
		while (k < 1 && contrast(out, PANEL) < 4.5) {
			k += 0.08;
			out = c.map(function (v) { return Math.max(0, Math.round(v * (1 - k))); });
		}
		return 'rgb(' + out.join(',') + ')';
	}
	function colours() {
		each(doc.querySelectorAll('.trow1 [style*="color"], .trow2 [style*="color"], .post_body [style*="color"], .signature [style*="color"], .post_author [style*="color"]'), function (el) {
			if (el.style.backgroundColor || el.closest('.thead, .tcat, .tfoot')) { return; }
			var c = parse(getComputedStyle(el).color);
			if (c && contrast(c, PANEL) < 4.5) { el.style.setProperty('color', darker(c), 'important'); }
		});
	}

	/* ---- members without a picture get a tile in a wrapping-paper colour, with their first letter ---- */
	function letters() {
		each(doc.querySelectorAll('img[src*="default_avatar"]'), function (img) {
			/* on the User CP the picture's own text is a sentence ("This is your Avatar"), so the signed-in name is used */
			var own = /usercp\.php$/.test(location.pathname) ? doc.querySelector('#panel .upper .welcome a') : null;
			var name = own ? own.textContent.trim() : (img.getAttribute('alt') || img.getAttribute('title') || '').trim(), scopes, found, j, k;
			if (!name) {
				/* the name sits next to the picture: in the post's author box, else the row, else the window around it (the portal nests two) */
				scopes = [img.closest('.post_author'), img.closest('tr'), img.closest('table')];
				if (scopes[2] && scopes[2].parentElement) { scopes.push(scopes[2].parentElement.closest('table')); }
				for (j = 0; j < scopes.length && !name; j++) {
					found = scopes[j] ? scopes[j].querySelectorAll('.largetext a, .largetext strong, a[href*="uid="]') : [];
					for (k = 0; k < found.length && !name; k++) { name = found[k].textContent.trim(); }
				}
			}
			if (!name || /\s{2,}/.test(name)) { return; }
			var size = img.getAttribute('width') || img.width || 40, sum = 0, i = 0;
			for (; i < name.length; i++) { sum = (sum * 31 + name.charCodeAt(i)) % 100003; }
			var tile = doc.createElement('span'), letter = doc.createElement('span');
			tile.className = 'bc-ava bc-c' + (sum % 10);
			tile.setAttribute('aria-hidden', 'true');
			tile.style.width = tile.style.height = size + 'px';
			tile.style.fontSize = Math.round(size * 0.46) + 'px';
			letter.textContent = name.charAt(0).toUpperCase();
			tile.appendChild(letter);
			img.parentNode.replaceChild(tile, img);
		});
	}

	/* ---- dark: the moon button swaps the palette; the choice is kept (the page head applies it before anything paints) ---- */
	function dark() {
		var KEY = 'beyondchristmas-dark', root = doc.documentElement, button = doc.querySelector('.bc-dark-toggle');
		if (!button) { return; }
		var timer = 0;
		function isDark() { return root.getAttribute('data-bc') === 'dark'; }
		/* now and then a shooting star crosses the night sky */
		function shoot() {
			if (!isDark()) { return; }
			if (!doc.hidden) {
				var star = doc.createElement('i');
				star.className = 'bc-shoot';
				star.style.left = (4 + Math.random() * 55) + '%';
				star.style.top = (4 + Math.random() * 38) + '%';
				star.style.setProperty('--a', (16 + Math.random() * 22) + 'deg');
				star.addEventListener('animationend', function () { if (star.parentNode) { star.parentNode.removeChild(star); } });
				doc.body.appendChild(star);
			}
			timer = setTimeout(shoot, 9000 + Math.random() * 14000);
		}
		function sky() { clearTimeout(timer); if (isDark()) { timer = setTimeout(shoot, 2500 + Math.random() * 3000); } }
		button.hidden = false;
		button.setAttribute('aria-pressed', isDark() ? 'true' : 'false');
		sky();
		button.addEventListener('click', function () {
			var on = !isDark();
			if (on) { root.setAttribute('data-bc', 'dark'); } else { root.removeAttribute('data-bc'); }
			button.setAttribute('aria-pressed', on ? 'true' : 'false');
			try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (err) {}
			sky();
		});
	}

	/* ---- bare radio buttons and tick boxes on the search page get their words tied to them, so a line never splits them ---- */
	function options() {
		if (!/(^| )bc-page-search( |$)/.test(doc.documentElement.className)) { return; }
		each(doc.querySelectorAll('#content input.radio, #content input.checkbox'), function (input) {
			var next = input.nextSibling;
			if (input.closest('label') || !next || next.nodeType !== 3 || !next.nodeValue.trim()) { return; }
			var label = doc.createElement('label');
			label.className = 'bc-opt';
			input.parentNode.insertBefore(label, input);
			label.appendChild(input);
			label.appendChild(next);
		});
	}
	/* ---- find a forum: type to narrow the list; "/" jumps to the box, Escape clears it ---- */
	function finder() {
		var box = doc.querySelector('.bc-find'), cats = doc.querySelectorAll('table.bc-cat');
		var field = box && box.querySelector('input'), note = box && box.querySelector('.bc-none');
		if (field && cats.length) {
			note.textContent = box.getAttribute('data-none');
			box.hidden = false;
			field.addEventListener('input', function () {
				var q = field.value.trim().toLowerCase(), shown = 0;
				each(cats, function (cat) {
					var any = false, gap = cat.nextElementSibling;
					each(cat.querySelectorAll('tbody tr'), function (row) {
						if (!row.querySelector('.trow1, .trow2')) { return; }
						var hit = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
						row.hidden = !hit;
						any = any || hit;
					});
					cat.hidden = !any;
					if (gap && gap.tagName === 'BR') { gap.hidden = !any; }
					if (any) { shown++; }
				});
				note.hidden = !!shown;
			});
		}
		doc.addEventListener('keydown', function (e) {
			var t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
			if (e.key === 'Escape' && field && t === field) { field.value = ''; field.dispatchEvent(new Event('input')); field.blur(); return; }
			if (e.key !== '/' || typing || e.ctrlKey || e.metaKey || e.altKey) { return; }
			var target = (field && !box.hidden && field) || doc.querySelector('#panel input[name="keywords"]');
			if (target) { e.preventDefault(); target.focus(); }
		});
	}

	/* ---- a member's profile: the top card gets a banner, and the main numbers hang on it as tags ---- */
	function profile() {
		var card = null, list, wanted, found = 0;
		each(doc.querySelectorAll('#content fieldset'), function (f) {
			var t = f.firstElementChild;
			if (!card && t && t.tagName === 'TABLE' && t.querySelector('.largetext') && t.querySelector('td[valign="middle"]')) { card = f; }
		});
		if (!card) { return; }
		card.classList.add('bc-pro');
		list = doc.createElement('ul');
		list.className = 'bc-tags bc-pstats';
		/* each number is found by where its row links to (so it works in any language) and named with the board's own label */
		wanted = ['a[href*="action=finduser&"]', 'a[href*="action=finduserthreads"]', 'a[href*="reputation.php"]'];
		wanted.forEach(function (sel) {
			var link = doc.querySelector('#content ' + sel), row = link && link.closest('tr'), name, value, li, b, s;
			if (!row || row.cells.length < 2 || card.contains(row)) { return; }
			name = row.cells[0].textContent.replace(/[:\uFF1A]\s*$/, '').trim();
			value = (row.cells[1].textContent.match(/-?\d[\d,.]*/) || [''])[0];
			if (!name || !value) { return; }
			li = doc.createElement('li'); b = doc.createElement('b'); s = doc.createElement('span');
			b.textContent = value; s.textContent = name;
			li.appendChild(b); li.appendChild(s); list.appendChild(li);
			found++;
		});
		if (found) { card.appendChild(list); }
		/* the avatar wears a hat */
		var ava = card.querySelector('td[valign="middle"]');
		if (ava && !ava.querySelector('.bc-hat')) { ava.insertAdjacentHTML('beforeend', '<span class="bc-hat" aria-hidden="true"><i></i></span>'); }
	}

	/* ---- a hat's floppy tip swings about its root when the pointer passes over, or is tapped ---- */
	function hats() {
		var list = [], SPRING = 34, DRAG = 2.3, LIMIT = 1.1, frame = 0, last = 0;
		function step(now) {
			var dt = Math.min((now - (last || now)) / 1000, 0.04), live = false;
			last = now;
			list.forEach(function (h) {
				if (!h.a && !h.v) { return; }
				h.v += (-SPRING * Math.sin(h.a) - DRAG * h.v) * dt;
				h.a += h.v * dt;
				if (h.a > LIMIT || h.a < -LIMIT) { h.a = h.a > 0 ? LIMIT : -LIMIT; h.v *= -0.4; }
				if (Math.abs(h.a) < 0.002 && Math.abs(h.v) < 0.03) { h.a = h.v = 0; } else { live = true; }
				h.tip.style.transform = 'rotate(' + h.a.toFixed(4) + 'rad)';
			});
			frame = live ? requestAnimationFrame(step) : 0;
			if (!live) { last = 0; }
		}
		function kick(h, push) {
			h.v = Math.max(-9, Math.min(9, h.v + push));
			if (!frame) { frame = requestAnimationFrame(step); }
		}
		each(doc.querySelectorAll('.bc-hat'), function (hat) {
			var h = { tip: hat.firstElementChild, a: 0, v: 0 }, host = hat.parentNode, lastX = null;
			list.push(h);
			/* the pointer sweeps the tip along; leaving and coming back flicks it again */
			host.addEventListener('pointermove', function (e) {
				var dx = e.movementX ? e.movementX : (lastX === null ? 0 : e.clientX - lastX);
				lastX = e.clientX;
				if (dx) { kick(h, -dx * 0.14); }
			});
			host.addEventListener('pointerenter', function () { lastX = null; kick(h, -2.2); });
			host.addEventListener('pointerdown', function () { kick(h, -5); });
		});
		/* one swing when the page opens, so the logo shows it can move */
		if (list.length) { setTimeout(function () { kick(list[0], -4); }, 900); }
	}

	/* ---- the garland's baubles hang on strings and swing when the pointer brushes past them ---- */
	function ornaments() {
		var strip = doc.querySelector('.bc-lights');
		if (!strip) { return; }
		var TILE = 260, SLOTS = [[78, 27, 'm'], [130, 29, 'l'], [184, 27, 'm'], [232, 22, 's']], KINDS = ['red', 'gold', 'blue', 'green', 'silver', 'plum'];
		var SPRING = 60, DRAG = 1.5, LIMIT = 1.2, balls = [], built = -1, frame = 0, last = 0, lastX = null, timer = 0;

		function build() {
			var tiles = Math.ceil(strip.clientWidth / TILE), t, s, el, n = 0;
			if (tiles === built) { return; }
			built = tiles;
			each(strip.querySelectorAll('.bc-orn'), function (o) { o.parentNode.removeChild(o); });
			balls = [];
			for (t = 0; t < tiles; t++) {
				for (s = 0; s < SLOTS.length; s++, n++) {
					if (t * TILE + SLOTS[s][0] > strip.clientWidth - 12) { continue; }
					el = doc.createElement('span');
					el.className = 'bc-orn bc-' + KINDS[(n * 5 + t) % KINDS.length] + ' ' + SLOTS[s][2] + (n % 3 === 0 ? ' st' : '');
					el.style.left = (t * TILE + SLOTS[s][0]) + 'px';
					el.style.top = SLOTS[s][1] + 'px';
					el.appendChild(doc.createElement('i'));
					strip.appendChild(el);
					balls.push({ el: el, a: 0, v: 0 });
				}
			}
		}
		function step(now) {
			var dt = Math.min((now - (last || now)) / 1000, 0.04), live = false;
			last = now;
			balls.forEach(function (b) {
				if (!b.a && !b.v) { return; }
				/* a pendulum: gravity pulls it back, the air slows it */
				b.v += (-SPRING * Math.sin(b.a) - DRAG * b.v) * dt;
				b.a += b.v * dt;
				if (b.a > LIMIT || b.a < -LIMIT) { b.a = b.a > 0 ? LIMIT : -LIMIT; b.v *= -0.4; }
				if (Math.abs(b.a) < 0.002 && Math.abs(b.v) < 0.03) { b.a = b.v = 0; } else { live = true; }
				b.el.style.transform = 'rotate(' + b.a.toFixed(4) + 'rad)';
			});
			frame = live ? requestAnimationFrame(step) : 0;
			if (!live) { last = 0; }
		}
		function kick(i, push) {
			var b = balls[i];
			if (!b) { return; }
			b.v = Math.max(-9, Math.min(9, b.v + push));
			if (!frame) { frame = requestAnimationFrame(step); }
		}
		function ball(e) {
			var o = e.target && e.target.closest ? e.target.closest('.bc-orn') : null, i = -1;
			if (o) { i = balls.map(function (b) { return b.el; }).indexOf(o); }
			return i;
		}
		/* brushing past swings a bauble the way the pointer moves, and nudges its neighbours a moment later */
		strip.addEventListener('pointermove', function (e) {
			var i = ball(e), dx = e.movementX !== undefined && e.movementX !== 0 ? e.movementX : (lastX === null ? 0 : e.clientX - lastX);
			lastX = e.clientX;
			if (i < 0 || !dx) { return; }
			kick(i, -dx * 0.1);
			setTimeout(function () { kick(i - 1, -dx * 0.03); kick(i + 1, -dx * 0.03); }, 110);
		});
		/* a tap (or a pointer that arrives without moving) pushes it away from the touch */
		strip.addEventListener('pointerdown', function (e) {
			var i = ball(e), r;
			if (i < 0) { return; }
			r = balls[i].el.firstChild.getBoundingClientRect();
			kick(i, e.clientX >= r.left + r.width / 2 ? 4.5 : -4.5);
		});
		window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(build, 160); });
		build();
	}

	ready(function () {
		hero();
		ornaments();
		profile();
		hats();
		scrolling();
		snow();
		progress();
		dark();
		options();
		letters();
		colours();
		finder();
		/* posts that MyBB loads later (quick edit, previews) */
		if (window.jQuery) { window.jQuery(doc).ajaxComplete(function () { colours(); letters(); }); }
	});
})();
