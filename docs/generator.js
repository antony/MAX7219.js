var generator = (function () {
    'use strict';

    function noop() { }
    function run(fn) {
        return fn();
    }
    function blank_object() {
        return Object.create(null);
    }
    function run_all(fns) {
        fns.forEach(run);
    }
    function is_function(thing) {
        return typeof thing === 'function';
    }
    function safe_not_equal(a, b) {
        return a != a ? b == b : a !== b || ((a && typeof a === 'object') || typeof a === 'function');
    }
    function is_empty(obj) {
        return Object.keys(obj).length === 0;
    }

    function append(target, node) {
        target.appendChild(node);
    }
    function insert(target, node, anchor) {
        target.insertBefore(node, anchor || null);
    }
    function detach(node) {
        node.parentNode.removeChild(node);
    }
    function destroy_each(iterations, detaching) {
        for (let i = 0; i < iterations.length; i += 1) {
            if (iterations[i])
                iterations[i].d(detaching);
        }
    }
    function element(name) {
        return document.createElement(name);
    }
    function text(data) {
        return document.createTextNode(data);
    }
    function space() {
        return text(' ');
    }
    function listen(node, event, handler, options) {
        node.addEventListener(event, handler, options);
        return () => node.removeEventListener(event, handler, options);
    }
    function attr(node, attribute, value) {
        if (value == null)
            node.removeAttribute(attribute);
        else if (node.getAttribute(attribute) !== value)
            node.setAttribute(attribute, value);
    }
    function set_style(node, key, value, important) {
        if (value === null) {
            node.style.removeProperty(key);
        }
        else {
            node.style.setProperty(key, value, important ? 'important' : '');
        }
    }
    function children(element) {
        return Array.from(element.childNodes);
    }
    function set_data(text, data) {
        data = '' + data;
        if (text.wholeText !== data)
            text.data = data;
    }
    function toggle_class(element, name, toggle) {
        element.classList[toggle ? 'add' : 'remove'](name);
    }

    let current_component;
    function set_current_component(component) {
        current_component = component;
    }

    const dirty_components = [];
    const binding_callbacks = [];
    const render_callbacks = [];
    const flush_callbacks = [];
    const resolved_promise = Promise.resolve();
    let update_scheduled = false;
    function schedule_update() {
        if (!update_scheduled) {
            update_scheduled = true;
            resolved_promise.then(flush);
        }
    }
    function add_render_callback(fn) {
        render_callbacks.push(fn);
    }
    let flushing = false;
    const seen_callbacks = new Set();
    function flush() {
        if (flushing)
            return;
        flushing = true;
        do {
            for (let i = 0; i < dirty_components.length; i += 1) {
                const component = dirty_components[i];
                set_current_component(component);
                update(component.$$);
            }
            set_current_component(null);
            dirty_components.length = 0;
            while (binding_callbacks.length)
                binding_callbacks.pop()();
            for (let i = 0; i < render_callbacks.length; i += 1) {
                const callback = render_callbacks[i];
                if (!seen_callbacks.has(callback)) {
                    seen_callbacks.add(callback);
                    callback();
                }
            }
            render_callbacks.length = 0;
        } while (dirty_components.length);
        while (flush_callbacks.length) {
            flush_callbacks.pop()();
        }
        update_scheduled = false;
        flushing = false;
        seen_callbacks.clear();
    }
    function update($$) {
        if ($$.fragment !== null) {
            $$.update();
            run_all($$.before_update);
            const dirty = $$.dirty;
            $$.dirty = [-1];
            $$.fragment && $$.fragment.p($$.ctx, dirty);
            $$.after_update.forEach(add_render_callback);
        }
    }
    const outroing = new Set();
    function transition_in(block, local) {
        if (block && block.i) {
            outroing.delete(block);
            block.i(local);
        }
    }

    const globals = (typeof window !== 'undefined'
        ? window
        : typeof globalThis !== 'undefined'
            ? globalThis
            : global);
    function mount_component(component, target, anchor) {
        const { fragment, on_mount, on_destroy, after_update } = component.$$;
        fragment && fragment.m(target, anchor);
        add_render_callback(() => {
            const new_on_destroy = on_mount.map(run).filter(is_function);
            if (on_destroy) {
                on_destroy.push(...new_on_destroy);
            }
            else {
                run_all(new_on_destroy);
            }
            component.$$.on_mount = [];
        });
        after_update.forEach(add_render_callback);
    }
    function destroy_component(component, detaching) {
        const $$ = component.$$;
        if ($$.fragment !== null) {
            run_all($$.on_destroy);
            $$.fragment && $$.fragment.d(detaching);
            $$.on_destroy = $$.fragment = null;
            $$.ctx = [];
        }
    }
    function make_dirty(component, i) {
        if (component.$$.dirty[0] === -1) {
            dirty_components.push(component);
            schedule_update();
            component.$$.dirty.fill(0);
        }
        component.$$.dirty[(i / 31) | 0] |= (1 << (i % 31));
    }
    function init(component, options, instance, create_fragment, not_equal, props, dirty = [-1]) {
        const parent_component = current_component;
        set_current_component(component);
        const prop_values = options.props || {};
        const $$ = component.$$ = {
            fragment: null,
            ctx: null,
            props,
            update: noop,
            not_equal,
            bound: blank_object(),
            on_mount: [],
            on_destroy: [],
            before_update: [],
            after_update: [],
            context: new Map(parent_component ? parent_component.$$.context : []),
            callbacks: blank_object(),
            dirty,
            skip_bound: false
        };
        let ready = false;
        $$.ctx = instance
            ? instance(component, prop_values, (i, ret, ...rest) => {
                const value = rest.length ? rest[0] : ret;
                if ($$.ctx && not_equal($$.ctx[i], $$.ctx[i] = value)) {
                    if (!$$.skip_bound && $$.bound[i])
                        $$.bound[i](value);
                    if (ready)
                        make_dirty(component, i);
                }
                return ret;
            })
            : [];
        $$.update();
        ready = true;
        run_all($$.before_update);
        $$.fragment = create_fragment ? create_fragment($$.ctx) : false;
        if (options.target) {
            if (options.hydrate) {
                const nodes = children(options.target);
                $$.fragment && $$.fragment.l(nodes);
                nodes.forEach(detach);
            }
            else {
                $$.fragment && $$.fragment.c();
            }
            if (options.intro)
                transition_in(component.$$.fragment);
            mount_component(component, options.target, options.anchor);
            flush();
        }
        set_current_component(parent_component);
    }
    class SvelteComponent {
        $destroy() {
            destroy_component(this, 1);
            this.$destroy = noop;
        }
        $on(type, callback) {
            const callbacks = (this.$$.callbacks[type] || (this.$$.callbacks[type] = []));
            callbacks.push(callback);
            return () => {
                const index = callbacks.indexOf(callback);
                if (index !== -1)
                    callbacks.splice(index, 1);
            };
        }
        $set($$props) {
            if (this.$$set && !is_empty($$props)) {
                this.$$.skip_bound = true;
                this.$$set($$props);
                this.$$.skip_bound = false;
            }
        }
    }

    /* docs/Generator.svelte generated by Svelte v3.31.2 */

    const { document: document_1 } = globals;

    function add_css() {
    	var style = element("style");
    	style.id = "svelte-cq9cel-style";
    	style.textContent = ".container.svelte-cq9cel.svelte-cq9cel{display:flex;flex-direction:column;justify-content:center;align-items:center;height:100vh;width:100vh}.color-picker.svelte-cq9cel.svelte-cq9cel{display:flex;align-items:center;gap:10px;margin-bottom:12px;font-family:Arial, sans-serif;font-size:18px}.swatch.svelte-cq9cel.svelte-cq9cel{width:24px;height:24px;padding:0;margin:0;border-radius:50%;border:2px solid #555;cursor:pointer}.swatch.svelte-cq9cel.svelte-cq9cel:hover{background:initial}.swatch.selected.svelte-cq9cel.svelte-cq9cel{border:3px solid black;transform:scale(1.15)}.display.svelte-cq9cel.svelte-cq9cel{display:flex}.controls.svelte-cq9cel.svelte-cq9cel{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.output-option.svelte-cq9cel.svelte-cq9cel{margin-top:12px;font:400 18px Arial, sans-serif;color:Buttontext;display:flex;align-items:center;gap:8px;cursor:pointer}.output-option.svelte-cq9cel input.svelte-cq9cel{width:16px;height:16px;cursor:pointer}textarea.svelte-cq9cel.svelte-cq9cel{position:absolute;left:-400px}.display.svelte-cq9cel>div.svelte-cq9cel{background-color:black}.led.svelte-cq9cel.svelte-cq9cel{height:32px;width:32px;margin:2px;border-radius:16px;background-color:grey}.lit.svelte-cq9cel.svelte-cq9cel{background-color:var(--led-color, lime)}button.svelte-cq9cel.svelte-cq9cel{margin-top:12px;font-family:Arial, sans-serif;font-size:18px;padding:12px 24px;border:2px solid darkslategrey;background:none;box-shadow:none;border-radius:0px}button.svelte-cq9cel.svelte-cq9cel:hover{background:darkslategrey;color:white}";
    	append(document_1.head, style);
    }

    function get_each_context_color(ctx, list, i) {
    	const child_ctx = ctx.slice();
    	child_ctx[17] = list[i];
    	return child_ctx;
    }

    function get_each_context(ctx, list, i) {
    	const child_ctx = ctx.slice();
    	child_ctx[18] = list[i];
    	child_ctx[20] = i;
    	return child_ctx;
    }

    function get_each_context_1(ctx, list, i) {
    	const child_ctx = ctx.slice();
    	child_ctx[21] = list[i];
    	child_ctx[23] = i;
    	return child_ctx;
    }

    function serialize_matrix(matrix, rotateOutputCW) {
    	const out = rotateOutputCW
    		? matrix.map((_, row) => matrix[0].map((__, col) => matrix[row][7 - col]))
    		: matrix.map((_, row) => matrix[0].map((__, col) => matrix[7 - col][7 - row]));
    	return "\n\t" + JSON.stringify(out) + "\n\t";
    }

    function create_swatch_block(ctx) {
    	let button;
    	let mounted;
    	let dispose;

    	function click_handler() {
    		return /*click_handler_swatch*/ ctx[9](/*color*/ ctx[17].value);
    	}

    	return {
    		c() {
    			button = element("button");
    			attr(button, "type", "button");
    			attr(button, "class", "swatch svelte-cq9cel");
    			attr(button, "title", /*color*/ ctx[17].name);
    			attr(button, "aria-label", /*color*/ ctx[17].name);
    			set_style(button, "background-color", /*color*/ ctx[17].value);
    			toggle_class(button, "selected", /*ledColor*/ ctx[3] === /*color*/ ctx[17].value);
    		},
    		m(target, anchor) {
    			insert(target, button, anchor);

    			if (!mounted) {
    				dispose = listen(button, "click", click_handler);
    				mounted = true;
    			}
    		},
    		p(new_ctx, dirty) {
    			ctx = new_ctx;

    			if (dirty & /*ledColor*/ 8) {
    				toggle_class(button, "selected", /*ledColor*/ ctx[3] === /*color*/ ctx[17].value);
    			}
    		},
    		d(detaching) {
    			if (detaching) detach(button);
    			mounted = false;
    			dispose();
    		}
    	};
    }

    function create_each_block_1(ctx) {
    	let div;
    	let mounted;
    	let dispose;

    	function click_handler() {
    		return /*click_handler_led*/ ctx[10](/*i*/ ctx[20], /*i2*/ ctx[23]);
    	}

    	return {
    		c() {
    			div = element("div");
    			attr(div, "class", "led svelte-cq9cel");
    			toggle_class(div, "lit", /*matrix*/ ctx[4][/*i*/ ctx[20]][/*i2*/ ctx[23]] === 1);
    		},
    		m(target, anchor) {
    			insert(target, div, anchor);

    			if (!mounted) {
    				dispose = listen(div, "click", click_handler);
    				mounted = true;
    			}
    		},
    		p(new_ctx, dirty) {
    			ctx = new_ctx;

    			if (dirty & /*matrix*/ 16) {
    				toggle_class(div, "lit", /*matrix*/ ctx[4][/*i*/ ctx[20]][/*i2*/ ctx[23]] === 1);
    			}
    		},
    		d(detaching) {
    			if (detaching) detach(div);
    			mounted = false;
    			dispose();
    		}
    	};
    }

    function create_each_block(ctx) {
    	let div;
    	let t;
    	let each_value_1 = /*r*/ ctx[18];
    	let each_blocks = [];

    	for (let i = 0; i < each_value_1.length; i += 1) {
    		each_blocks[i] = create_each_block_1(get_each_context_1(ctx, each_value_1, i));
    	}

    	return {
    		c() {
    			div = element("div");

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].c();
    			}

    			t = space();
    			attr(div, "class", "svelte-cq9cel");
    		},
    		m(target, anchor) {
    			insert(target, div, anchor);

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].m(div, null);
    			}

    			append(div, t);
    		},
    		p(ctx, dirty) {
    			if (dirty & /*matrix, toggle*/ 144) {
    				each_value_1 = /*r*/ ctx[18];
    				let i;

    				for (i = 0; i < each_value_1.length; i += 1) {
    					const child_ctx = get_each_context_1(ctx, each_value_1, i);

    					if (each_blocks[i]) {
    						each_blocks[i].p(child_ctx, dirty);
    					} else {
    						each_blocks[i] = create_each_block_1(child_ctx);
    						each_blocks[i].c();
    						each_blocks[i].m(div, t);
    					}
    				}

    				for (; i < each_blocks.length; i += 1) {
    					each_blocks[i].d(1);
    				}

    				each_blocks.length = each_value_1.length;
    			}
    		},
    		d(detaching) {
    			if (detaching) detach(div);
    			destroy_each(each_blocks, detaching);
    		}
    	};
    }

    function create_fragment(ctx) {
    	let div3;
    	let div0;
    	let span;
    	let t0;
    	let t1;
    	let div1;
    	let t2;
    	let textarea;
    	let textarea_value_value;
    	let t3;
    	let div2;
    	let button0;
    	let t4;
    	let t5;
    	let button1;
    	let t6;
    	let t7;
    	let button2;
    	let t8;
    	let t9;
    	let button3;
    	let t10;
    	let t11;
    	let button4;
    	let t12;
    	let t13;
    	let label;
    	let input;
    	let t14;
    	let mounted;
    	let dispose;

    	let swatch_values = /*colors*/ ctx[5];
    	let swatch_blocks = [];

    	for (let i = 0; i < swatch_values.length; i += 1) {
    		swatch_blocks[i] = create_swatch_block(get_each_context_color(ctx, swatch_values, i));
    	}

    	let each_value = /*matrix*/ ctx[4];
    	let each_blocks = [];

    	for (let i = 0; i < each_value.length; i += 1) {
    		each_blocks[i] = create_each_block(get_each_context(ctx, each_value, i));
    	}

    	return {
    		c() {
    			div3 = element("div");
    			div0 = element("div");
    			span = element("span");
    			t0 = text("Select LEDs color:");

    			for (let i = 0; i < swatch_blocks.length; i += 1) {
    				swatch_blocks[i].c();
    			}

    			t1 = space();
    			div1 = element("div");

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].c();
    			}

    			t2 = space();
    			textarea = element("textarea");
    			t3 = space();
    			div2 = element("div");
    			button0 = element("button");
    			t4 = text("Rotate 90° CCW");
    			t5 = space();
    			button1 = element("button");
    			t6 = text("Rotate 90° CW");
    			t7 = space();
    			button2 = element("button");
    			t8 = text("Invert");
    			t9 = space();
    			button3 = element("button");
    			t10 = text("Clear");
    			t11 = space();
    			button4 = element("button");
    			t12 = text(/*buttonText*/ ctx[1]);
    			t13 = space();
    			label = element("label");
    			input = element("input");
    			t14 = text(" Rotate exported matrix 90° CCW (for CW wired displays)");
    			attr(span, "class", "svelte-cq9cel");
    			attr(div0, "class", "color-picker svelte-cq9cel");
    			attr(div1, "class", "display svelte-cq9cel");
    			set_style(div1, "--led-color", /*ledColor*/ ctx[3]);
    			textarea.value = textarea_value_value = serialize_matrix(/*matrix*/ ctx[4], /*rotateOutputCW*/ ctx[2]);
    			attr(textarea, "class", "svelte-cq9cel");
    			attr(button0, "type", "button");
    			attr(button0, "class", "svelte-cq9cel");
    			attr(button1, "type", "button");
    			attr(button1, "class", "svelte-cq9cel");
    			attr(button2, "type", "button");
    			attr(button2, "class", "svelte-cq9cel");
    			attr(button3, "type", "button");
    			attr(button3, "class", "svelte-cq9cel");
    			attr(button4, "type", "button");
    			attr(button4, "class", "svelte-cq9cel");
    			attr(div2, "class", "controls svelte-cq9cel");
    			attr(input, "type", "checkbox");
    			attr(input, "class", "svelte-cq9cel");
    			attr(label, "class", "output-option svelte-cq9cel");
    			attr(div3, "class", "container svelte-cq9cel");
    		},
    		m(target, anchor) {
    			insert(target, div3, anchor);
    			append(div3, div0);
    			append(div0, span);
    			append(span, t0);

    			for (let i = 0; i < swatch_blocks.length; i += 1) {
    				swatch_blocks[i].m(div0, null);
    			}

    			append(div3, t1);
    			append(div3, div1);

    			for (let i = 0; i < each_blocks.length; i += 1) {
    				each_blocks[i].m(div1, null);
    			}

    			append(div3, t2);
    			append(div3, textarea);
    			/*textarea_binding*/ ctx[11](textarea);
    			append(div3, t3);
    			append(div3, div2);
    			append(div2, button0);
    			append(button0, t4);
    			append(div2, t5);
    			append(div2, button1);
    			append(button1, t6);
    			append(div2, t7);
    			append(div2, button2);
    			append(button2, t8);
    			append(div2, t9);
    			append(div2, button3);
    			append(button3, t10);
    			append(div2, t11);
    			append(div2, button4);
    			append(button4, t12);
    			append(div3, t13);
    			append(div3, label);
    			append(label, input);
    			input.checked = /*rotateOutputCW*/ ctx[2];
    			append(label, t14);

    			if (!mounted) {
    				dispose = [
    					listen(button0, "click", /*rotateCounterClockwise*/ ctx[12]),
    					listen(button1, "click", /*rotateClockwise*/ ctx[13]),
    					listen(button2, "click", /*invert*/ ctx[14]),
    					listen(button3, "click", /*clear*/ ctx[15]),
    					listen(button4, "click", /*copy*/ ctx[8]),
    					listen(input, "change", /*input_change_handler*/ ctx[16])
    				];
    				mounted = true;
    			}
    		},
    		p(ctx, [dirty]) {
    			if (dirty & /*colors, ledColor*/ 40) {
    				swatch_values = /*colors*/ ctx[5];
    				for (let i = 0; i < swatch_blocks.length; i += 1) {
    					swatch_blocks[i].p(get_each_context_color(ctx, swatch_values, i), dirty);
    				}
    			}

    			if (dirty & /*ledColor*/ 8) {
    				set_style(div1, "--led-color", /*ledColor*/ ctx[3]);
    			}

    			if (dirty & /*matrix, toggle*/ 144) {
    				each_value = /*matrix*/ ctx[4];
    				let i;

    				for (i = 0; i < each_value.length; i += 1) {
    					const child_ctx = get_each_context(ctx, each_value, i);

    					if (each_blocks[i]) {
    						each_blocks[i].p(child_ctx, dirty);
    					} else {
    						each_blocks[i] = create_each_block(child_ctx);
    						each_blocks[i].c();
    						each_blocks[i].m(div1, null);
    					}
    				}

    				for (; i < each_blocks.length; i += 1) {
    					each_blocks[i].d(1);
    				}

    				each_blocks.length = each_value.length;
    			}

    			if (dirty & /*matrix, rotateOutputCW*/ 20 && textarea_value_value !== (textarea_value_value = serialize_matrix(/*matrix*/ ctx[4], /*rotateOutputCW*/ ctx[2]))) {
    				textarea.value = textarea_value_value;
    			}

    			if (dirty & /*buttonText*/ 2) set_data(t12, /*buttonText*/ ctx[1]);

    			if (dirty & /*rotateOutputCW*/ 4) {
    				input.checked = /*rotateOutputCW*/ ctx[2];
    			}
    		},
    		i: noop,
    		o: noop,
    		d(detaching) {
    			if (detaching) detach(div3);
    			destroy_each(swatch_blocks, detaching);
    			destroy_each(each_blocks, detaching);
    			/*textarea_binding*/ ctx[11](null);
    			mounted = false;
    			run_all(dispose);
    		}
    	};
    }

    function instance($$self, $$props, $$invalidate) {
    	const colors = [
    		{ name: "Green", value: "lime" },
    		{ name: "Red", value: "#ff2a2a" },
    		{ name: "Yellow", value: "#ffd000" },
    		{ name: "Blue", value: "#2997ff" },
    		{ name: "White", value: "#ffffff" }
    	];

    	let json;
    	let buttonText = "Copy Matrix to Clipboard";
    	let rotateOutputCW = false;
    	let ledColor = "lime";
    	let matrix = new Array(8).fill(0).map(r => new Array(8).fill(0));

    	function selectColor(color) {
    		$$invalidate(3, ledColor = color);
    	}

    	function toggle(r, c) {
    		$$invalidate(4, matrix[r][c] = matrix[r][c] ? 0 : 1, matrix);
    	}

    	function rotateClockwise() {
    		$$invalidate(4, matrix = matrix.map((_, x) => matrix[0].map((__, y) => matrix[y][7 - x])));
    	}

    	function rotateCounterClockwise() {
    		$$invalidate(4, matrix = matrix.map((_, x) => matrix[0].map((__, y) => matrix[7 - y][x])));
    	}

    	function invert() {
    		$$invalidate(4, matrix = matrix.map(row => row.map(cell => cell ? 0 : 1)));
    	}

    	function clear() {
    		$$invalidate(4, matrix = new Array(8).fill(0).map(() => new Array(8).fill(0)));
    	}

    	function copy() {
    		json.select();
    		document.execCommand("copy");
    		$$invalidate(1, buttonText = "Copied!");

    		setTimeout(
    			() => {
    				$$invalidate(1, buttonText = "Copy Matrix to Clipboard");
    			},
    			2000
    		);
    	}

    	const click_handler_swatch = color => selectColor(color);
    	const click_handler_led = (i, i2) => toggle(i, i2);

    	function textarea_binding($$value) {
    		binding_callbacks[$$value ? "unshift" : "push"](() => {
    			json = $$value;
    			$$invalidate(0, json);
    		});
    	}

    	function input_change_handler() {
    		rotateOutputCW = this.checked;
    		$$invalidate(2, rotateOutputCW);
    	}

    	return [
    		json,
    		buttonText,
    		rotateOutputCW,
    		ledColor,
    		matrix,
    		colors,
    		selectColor,
    		toggle,
    		copy,
    		click_handler_swatch,
    		click_handler_led,
    		textarea_binding,
    		rotateCounterClockwise,
    		rotateClockwise,
    		invert,
    		clear,
    		input_change_handler
    	];
    }

    class Generator extends SvelteComponent {
    	constructor(options) {
    		super();
    		if (!document_1.getElementById("svelte-cq9cel-style")) add_css();
    		init(this, options, instance, create_fragment, safe_not_equal, {});
    	}
    }

    return Generator;

}());
