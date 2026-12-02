(function (Drupal, once, Popper, TomSelect) {

  const overlay = document.createElement('div');
  overlay.className = 'ts-overlay fixed top-displace-t left-displace-l right-displace-r bottom-displace-b w-full h-full z-100 invisible';
  overlay.style.display = 'none';
  overlay.style.setProperty('--animate-duration', '300ms');
  const overlayInner = document.createElement('div');
  overlayInner.className = 'ts-overlay-inner w-full h-full bg-neutral-950';
  overlayInner.style.opacity = '0.4';
  overlay.appendChild(overlayInner);
  document.body.appendChild(overlay);
  let isOpen = false;
  let overlayCloseController: AbortController | null = null;

  // If not clicking on the dropdown, close all dropdowns. This is necessary
  // because TomSelect doesn't always close dropdowns when clicking outside,
  // which can lead to issues with the overlay staying open.
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    // if target has a wrapper with .ts-dropdown
    if (isOpen && !target.closest('.ts-dropdown')) {
      isOpen = false;
    }
  });

  const baseSettings = {
    dropdownParent: document.body,
    maxOptions: null,
    wrapperClass: 'ts-wrapper overflow-hidden p-0!',
    controlClass: 'ts-control form-item-bg flex items-center gap-2 border-none focus:border-none focus:outline-none py-2 px-3',
    itemClass: 'item block form-item-content whitespace-nowrap',
    dropdownClass: 'ts-dropdown form--neo form-item-border bg-form-item-neutral overflow-hidden z-100 shadow-xl',
	  optionClass: 'option py-2 leading-none is-active:bg-primary-500 is-active:text-primary-500-content',
    onInitialize: function() {
      const instance = this as any;
      const el = instance.input;
      const control = instance.control as HTMLElement;
      if (el.classList.contains('use-neo-tooltip') && Drupal.behaviors.neoTooltip) {
        control.classList.add('use-neo-tooltip');
        for (const key in el.dataset) {
          if (key.startsWith('tippy')) {
            control.dataset[key] = el.dataset[key];
          }
        }
        Drupal.behaviors.neoTooltip.attach(instance.wrapper);
      }

      // Will un every 250ms to check if the dropdown is open and update the
      // width of the dropdown.
      instance.dropdownWatch = null;
      instance.dropdownWatchCb = () => {
        const rect = instance.wrapper.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          // When parent is hidden, close the dropdown.
          instance.close();
          return;
        }
        instance.dropdown.style.maxWidth = Math.max(rect.width, 240) + 'px';
        setTimeout(() => {
          if (instance.popper) {
            instance.popper.update();
          }
        }, 0);
      }
    },
    onDropdownOpen: function() {
      const instance = this as any;
      isOpen = true;

      // Abort any pending close animation listener.
      if (overlayCloseController) {
        overlayCloseController.abort();
        overlayCloseController = null;
      }
      overlay.classList.remove('neo-animate--fadeOut');
      overlay.getAnimations().forEach(a => a.cancel());

      // Overlay show
      document.querySelector('body')?.classList.add('ts-open');
      overlay.style.display = 'block';
      setTimeout(() => {
        overlay.classList.remove('invisible');
        overlay.classList.add('neo-animate--animated', 'neo-animate--fadeIn');
      });

      const scheme = closestSchemeClass(instance.wrapper);
      if (scheme) {
        instance.dropdown.classList.add(scheme.schemeClass);
      }

      instance.dropdownWatchCb();
      instance.dropdownWatch = setInterval(instance.dropdownWatchCb, 250);
      // Utilize Popper.js to position the dropdown.
      instance.popper = Popper.createPopper(instance.wrapper, instance.dropdown, {
        placement: 'bottom-start',
        modifiers: [
          {
            name: 'flip',
            options: {
              fallbackPlacements: ['bottom-start', 'bottom-end', 'top-start', 'top-end'],
            },
          },
          {
            name: 'preventOverflow',
            options: {
              boundary: 'viewport',
              padding: 4,
            },
          },
        ],
      });
    },
    onDropdownClose: function() {
      const instance = this as any;

      // Overlay hide
      document.querySelector('body')?.classList.remove('ts-open');
      overlay.classList.remove('neo-animate--fadeIn');
      overlay.classList.add('neo-animate--fadeOut');
      overlayCloseController = new AbortController();
      overlay.addEventListener('animationend', () => {
        overlay.style.display = 'none';
        overlay.classList.add('invisible');
        overlay.classList.remove('neo-animate--animated', 'neo-animate--fadeOut');
        overlayCloseController = null;
      }, { once: true, signal: overlayCloseController.signal });

      clearInterval(instance.dropdownWatch);
      instance.dropdown.classList.remove('is-open');
      instance.popper.destroy();
      instance.popper = null
    },
    onFocus: function() {
      if (Drupal.behaviors.neoTooltip) {
        Drupal.behaviors.neoTooltip.disableAll();
      }
    },
    onBlur: function() {
      if (Drupal.behaviors.neoTooltip) {
        Drupal.behaviors.neoTooltip.enableAll();
      }
    },
    render: {},
  };

  const styleClean = function (this: any, settings: any) {
    const instance = this as any;
    var el: HTMLSpanElement;
    var badgeEl: HTMLSpanElement;
    var titleEl: HTMLSpanElement;
    let title = instance.input.dataset.neoTitle || '';

    const itemCount = function () {
      // Remove all existing item nodes.
      instance.control.querySelectorAll('.item').forEach((node: HTMLElement) => {
        node.style.display = 'none';
      });
      if (settings.multiple) {
        badgeEl.style.display = instance.items.length > 0 ? 'inline-block' : 'none';
        if (instance.items.length > 0) {
          badgeEl.innerText = `${instance.items.length}`;
        } else {
          badgeEl.innerText = '';
        }
      }
      else {
        badgeEl.style.display = 'none';
      }
    };

    instance.on("initialize", () => {
      if (title) {
        const parent = instance.control.closest('.form--item') as HTMLElement;
        parent.querySelector('.form-label')?.classList.add('sr-only');
      }
      instance.control.querySelector('input').remove();
      el = document.createElement("span");
      el.className = "ts-n-items flex items-center whitespace-nowrap";
      titleEl = document.createElement("span");
      titleEl.className = "ts-n-title text-sm";
      if (!settings.multiple) {
        const val = instance.getValue();
        if (val) {
          const option = instance.options[val];
          if (option) {
            title = option.text;
          }
        }
      }
      titleEl.innerText = title || instance.settings.placeholder;
      el.append(titleEl);
      badgeEl = document.createElement("span");
      badgeEl.className = "badge bg-primary-500 text-primary-500-content ml-1";
      el.append(badgeEl);
      instance.control.prepend(el);
      itemCount();
    });

    instance.on("item_remove", itemCount);
    instance.on("item_add", itemCount);
  };

  TomSelect.define("style_clean", styleClean);

  function closestSchemeClass(el: Element | null): { element: Element, schemeClass: string } | null {
    while (el) {
      const classList = Array.from(el.classList); // <-- fixes TS warning
      for (const cls of classList) {
        if (cls.startsWith('scheme-')) {
          return { element: el, schemeClass: cls };
        }
      }
      el = el.parentElement;
    }
    return null;
  }

  /**
   * Splits a Drupal "tags" string into its individual, still-encoded tags.
   *
   * Mirrors \Drupal\Component\Utility\Tags::explode(). Entity autocomplete
   * elements separate values with commas, so any label that itself contains a
   * comma or a double quote arrives wrapped in double quotes (with inner
   * quotes doubled). TomSelect's own parsing splits on the delimiter alone,
   * which tears "Rob Copouls, PE (21)" into two items.
   *
   * The returned tags stay encoded so that joining them back together with the
   * TomSelect delimiter produces a string Drupal can explode again.
   */
  function tagsExplode(tags: string): string[] {
    const regexp = /(?:^|,\s*)("[^"]*(?:""[^"]*)*"|[^",]*)/g;
    const result: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regexp.exec(tags)) !== null) {
      // A zero-length match would leave lastIndex untouched and spin forever.
      if (match.index === regexp.lastIndex) {
        regexp.lastIndex++;
      }
      const tag = match[1].trim();
      if (tag !== '' && result.indexOf(tag) === -1) {
        result.push(tag);
      }
    }
    return result;
  }

  /**
   * Unwraps a single encoded tag for display. Mirrors Tags::explode()'s
   * per-tag cleanup. A tag without wrapping quotes is returned untouched.
   */
  function tagsDecode(tag: string): string {
    return tag.replace(/^"(.*)"$/, '$1').replace(/""/g, '"').trim();
  }

  /**
   * Quotes a tag that would otherwise be split apart on the comma. Mirrors
   * \Drupal\Component\Utility\Tags::encode().
   */
  function tagsEncode(tag: string): string {
    if (tag.indexOf(',') !== -1 || tag.indexOf('"') !== -1) {
      return '"' + tag.replace(/"/g, '""') + '"';
    }
    return tag;
  }

  // TomSelect derives `splitOn` from the delimiter and uses it to break pasted
  // text into items, via String.match() then String.split(). Supplying an
  // object with the matching well-known symbols keeps quoted labels intact.
  const tagsSplitter = {
    [Symbol.match]: (value: string) => (value.indexOf(',') !== -1 ? [value] : null),
    [Symbol.split]: (value: string) => tagsExplode(value),
  };

  function findEmptyOption(selectElement: HTMLSelectElement): HTMLOptionElement | null {
    const options = selectElement.options;

    for (let i = 0; i < options.length; i++) {
      const option = options[i];
      if (option.value === "") {
        return option;
      }
    }

    return null; // No empty option found
  }

  Drupal.behaviors.neoTomSelect = {
    attach: () => {
      once('neo.tom', 'select.neo-select').forEach((el) => {
        if (el instanceof HTMLSelectElement) {
          var observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
              if (entry.intersectionRatio > 0) {
                observer.disconnect();
                const parent = el.closest('.form--item') as HTMLElement;
                const style = el.dataset.neoStyle || 'default';
                const multiple = el.multiple;
                if (parent) {
                  parent.classList.add('neo-tom-wrapper');
                  parent.classList.add('neo-tom-select-wrapper');
                }
                let settings = {
                  allowEmptyOption: findEmptyOption(el) !== null,
                  selectOnTab: true,
                  plugins: {
                    dropdown_input: {},
                  },
                  placeholder: 'Search...',
                } as any;
                if (multiple) {
                  parent.classList.add('neo-tom-multiple');
                  settings = {...settings, ...{
                    maxOptions: null,
                  }};
                }
                if (style === 'clean') {
                  settings.plugins.style_clean = {
                    multiple: multiple,
                  };
                  if (multiple) {
                    settings.plugins.checkbox_options = {};
                  }
                }
                else if (multiple) {
                  settings = {...settings, ...{
                    plugins: {
                      drag_drop: {},
                      remove_button: {
                        title:'Remove this item',
                      }
                    }
                  }};
                }
                // `render` gets its own object so the renderers below cannot
                // leak into the autocomplete instances that share baseSettings.
                const finalSettings = {...settings, ...baseSettings, render: {} as any};
                finalSettings.render.item = function(data:any, escape:Function) {
                  return '<div>' + escape(data.text) + '</div>';
                };
                finalSettings.render.option = function(data:any, escape:Function) {
                  return '<div>' + escape(data.text) + '</div>';
                };
                let refocus = false;
                if (el === document.activeElement) {
                  // In Chrome, the select element remains focused after
                  // being replaced, which can lead to focus issues. Blurring
                  // the element before initializing TomSelect can help mitigate
                  // this.
                  refocus = multiple; // Only refocus if it's a multiple select, as single selects will focus the first option by default.
                  el.blur();
                }
                const control = new TomSelect(el, finalSettings);
                if (refocus) {
                  if (isOpen) {
                    control.focus();
                  }
                }
                el.addEventListener('change', function () {
                  let newValue:string | string[] = el.value;
                  if (el.multiple) {
                    newValue = [];
                    for (const option of el.options) {
                      if (option.selected) {
                        newValue.push(option.value);
                      }
                    }
                  }
                  if (control.getValue() !== newValue) {
                    control.setValue(newValue, true);
                  }
                });
                if (el.multiple) {
                  control.removeOption('_none');
                }
              }
            });
          });
          observer.observe(el);
        }
      });

      once('neo.tom', 'input.neo-entity-autocomplete').forEach(el => {
        if (!(el instanceof HTMLInputElement)) {
          return;
        }
        var observer = new IntersectionObserver((entries, observer) => {
          entries.forEach(entry => {
            if (entry.intersectionRatio > 0) {
              observer.disconnect();
              const parent = el.parentElement;
              const multiple = el.classList.contains('neo-select-multi');
              const autocreate = el.classList.contains('neo-autocreate');
              if (parent) {
                parent.classList.add('neo-tom-wrapper');
              }
              // Seed the initial items ourselves. TomSelect would otherwise
              // split the input value on the delimiter, which breaks labels
              // that legitimately contain a comma.
              const initialTags = tagsExplode(el.value);
              let settings = {
                valueField: 'value',
                labelField: 'label',
                searchField: [],
                options: initialTags.map(tag => ({ value: tag, label: tagsDecode(tag) })),
                items: initialTags,
                splitOn: tagsSplitter,
                create: function (input: string) {
                  // Keep created values encoded so a typed comma survives the
                  // round trip back through Drupal's tag parsing.
                  const label = tagsDecode(input.trim());
                  return { value: tagsEncode(label), label: label };
                },
                createOnBlur: autocreate,
                dropdownParent: document.body,
                maxItems: 1,
                load: function(query:any, callback:any) {
                  const path = el.dataset.autocompletePath as string;
                  const url = path + (path.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query);
                  this.clearOptions();
                  fetch(url)
                    .then(response => response.json())
                    .then(json => {
                      callback(json);
                    }).catch(()=>{
                      callback();
                    });
                },
                plugins: {},
              } as any;
              const blacklist = el.dataset.autocompleteFirstCharacterBlacklist || false;
              if (blacklist) {
                settings.shouldLoad = function(query:any) {
                  if (query.length > 0 && blacklist.includes(query[0])) {
                    return false;
                  }
                  return true;
                }
              }
              if (multiple) {
                settings = {...settings, ...{
                  maxItems: null,
                  onItemAdd: function() {
                    const select = this as any;
                    select.setTextboxValue('');
                    select.refreshOptions();
                  },
                  plugins: {
                    drag_drop: {},
                    remove_button: {
                      title:'Remove this item',
                    }
                  }
                }};
              }
              else {
                settings.plugins.clear_button = {};
              }
              // `render` gets its own object so the renderers below cannot leak
              // into the select instances that share baseSettings.
              const finalSettings = {...settings, ...baseSettings, render: {} as any};
              finalSettings.render.item = function(data:any, escape:Function) {
                // The stored value stays encoded for submission; strip the
                // wrapping quotes so the tag reads as the plain label.
                return '<div>' + escape(tagsDecode(data[finalSettings.valueField] || '')) + '</div>';
              };
              finalSettings.render.option = function(data:any, escape:Function) {
                // Allow HTML in the option text.
                let label = data[finalSettings.labelField] || '';
                if (data.option) {
                  label = data.option;
                  // Remove all script tags and their content
                  let sanitized = label.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
                  // Remove event handlers
                  sanitized = sanitized.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '');
                  // Remove javascript: URLs
                  sanitized = sanitized.replace(/javascript:/gi, '');
                  // Remove data: URLs (can contain JS)
                  sanitized = sanitized.replace(/data:/gi, '');
                return '<div>' + sanitized + '</div>';
                }
                return '<div>' + escape(label) + '</div>';
              };
              finalSettings.render.option_create = function(data:any, escape:any) {
                if (autocreate) {
                  return '<div class="create">Create <strong>' + escape(data.input) + '</strong>&hellip;</div>';
                }
                return '<div class="create">Use <strong>' + escape(data.input) + '</strong>&hellip;</div>';
              }
              const control = new TomSelect(el, finalSettings);
              control.on('change', function (_value:any) {
                // Trigger autocomplete close event.
                const autocompleteCloseEvent = new CustomEvent('autocompleteclose', {
                  bubbles: true,
                  cancelable: true,
                  detail: {} // You can add custom data here if needed
                });
                // Dispatch the event
                control.input.dispatchEvent(autocompleteCloseEvent);

                // Trigger an input event on the form to notify that the value
                // has changed.
                const form = control.input.closest('form');
                if (form) {
                  const inputEvent = new InputEvent('input', {
                    bubbles: true,
                    cancelable: true,
                  });
                  form.dispatchEvent(inputEvent);
                }
              });

            }
          });
        });
        observer.observe(el);
      });
    }
  };

})(Drupal, once, Popper, TomSelect);
