// Declare constants (mostly static objects like the playground and the header objects)
const const_preview = document.getElementById('preview');

const const_playground_cont = document.getElementById('playground-container');
const const_playground = document.getElementById('playground');

// UI-Elements
const const_action_list = document.getElementById('actionlist');

const const_trash_bin = document.getElementById('trash-bin');
const const_zoom_in = document.getElementById('zoom-in');
const const_zoom_out = document.getElementById('zoom-out');

const const_banned_ids_onhovered = ['trash-bin'];

// #region Interaction with elements
var onpressed = false, onpressed_element = null, onhovered_container = null, onhovered_element = null;
var drag_anchor_point_x = 0, drag_anchor_point_y = 0;
var onhov_element_center = 0;

var mouse_button_pressed = 0;

function selfCMS_moveElementToPos(m_event, move_el, relative) {
    if (move_el != null && const_action_list != null) {
        var move_el_scale = move_el.style.scale;
        var origin_x = m_event.clientX - const_action_list.offsetWidth;

        // Either attach the element directly to the cursor or pivot it by using an anchor point
        if (relative == false) {
            move_el.style.left = (origin_x - (move_el.offsetWidth / 2) )+"px";
            move_el.style.top = (m_event.clientY + (1 - 2 / move_el_scale) )+"px";
        } else {
            move_el.style.left = -(drag_anchor_point_x - origin_x)+"px";
            move_el.style.top = -(drag_anchor_point_y - m_event.clientY)+"px";
        }
    }
}

// If the user is pressing (or releasing) any mouse button inside the viewport
['mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function(event) {
    window.addEventListener(event, function(m_event) {
        onpressed = !onpressed;
        mouse_button_pressed = m_event.button;

        if (const_playground_cont != null && const_playground != null) {
            // Releasing the mouse button
            if (onpressed == false) {
                const_playground_cont.style.cursor = "";

                // If the user releases any mouse button (not pressing any mouse button), the element will be re-appended to the playground
                if (onpressed_element != null) {
                    if (onhovered_container == null) {
                        // Retain position after mouse button releases
                        var const_playground_scale = const_playground.style.scale;
                        var diff_element_top = onpressed_element.offsetTop - const_playground.getBoundingClientRect().top;
                        var diff_element_left = onpressed_element.getBoundingClientRect().left - const_playground.getBoundingClientRect().left;

                        console.log(const_playground.getBoundingClientRect().top);

                        const_playground.appendChild(onpressed_element);
                        onpressed_element.style.top = ( (diff_element_top - 15) / const_playground_scale)+"px";
                        onpressed_element.style.left = (diff_element_left / const_playground_scale)+"px";
                    } else {
                        // Check if the user is currently hovering over an element
                        if (onhovered_element != null && (onhovered_element.id!= null && const_banned_ids_onhovered.find(banned_id => banned_id != onhovered_element.id) ) ) {
                            // Make sure it's inside a container
                            if (onhovered_element.parentNode == onhovered_container) {
                                // Place the holding element either before or after the currently element hovered on
                                // Depending on whether the mouse y value is lower or higher than the element's y value
                                if (m_event.clientY <= onhov_element_center) {
                                    onhovered_container.insertBefore(onpressed_element, onhovered_element);
                                } else if (m_event.clientY > onhov_element_center) {
                                    onhovered_container.insertBefore(onpressed_element, onhovered_element.nextSibling);
                                }
                            } else {
                                onhovered_container.appendChild(onpressed_element);
                            }

                            onhovered_element.style.borderTop = '';
                            onhovered_element.style.borderBottom = '';
                        } else {
                            onhovered_container.appendChild(onpressed_element);
                        }
                        
                        onpressed_element.style.top = '';
                        onpressed_element.style.left = '';
                        onhovered_container.style.borderColor = 'black';
                    }

                    // If 'onhovered_element' is the trash bin, remove the element stored in 'onpressed_element'
                    if (onhovered_element != null && onhovered_element == const_trash_bin) {
                        let onpressed_parent = onpressed_element.parentNode;
                        onpressed_parent.removeChild(onpressed_element);
                    }

                    onpressed_element.style.pointerEvents = 'all';
                    onpressed_element.style.scale = '';
                }

                // Reset every variable connected with mouse actions
                onpressed_element = null;
                onhovered_container = null;
            } else {
                if (onpressed_element != null || mouse_button_pressed == 1) {
                    const_playground_cont.style.cursor = "grabbing";
                }

                // If right mouse button is pressed
                if (mouse_button_pressed == 1) {
                    if (onpressed_element == null && const_action_list != null) {
                        drag_anchor_point_x = (m_event.clientX - const_action_list.offsetWidth) - const_playground.offsetLeft;
                        drag_anchor_point_y = m_event.clientY - const_playground.offsetTop;
                    }
                }
            }
        }
    })
});
// If the user is moving his cursor inside the viewport
['mousemove', 'touchmove'].forEach(function(event) {
    window.addEventListener(event, function(m_event) {
        // If the user is pressing any mouse button and an element is attached to the cursor, move / update the element
        if (onpressed == true && onpressed_element != null) {
            selfCMS_moveElementToPos(m_event, onpressed_element, false);

            if (onhovered_element != null && (onhovered_element.id != null && const_banned_ids_onhovered.find(banned_id => banned_id != onhovered_element.id) ) ) {
                if ( (onhovered_element != onhovered_container && onhovered_element != onpressed_element) && onhovered_element.parentNode == onhovered_container) {
                    onhov_element_center = onhovered_element.getBoundingClientRect().top + onhovered_element.getBoundingClientRect().height/2;

                    if (m_event.clientY <= onhov_element_center) {
                        onhovered_element.style.borderTop = '3px solid lightgreen';
                        onhovered_element.style.borderBottom = '';
                    } else if (m_event.clientY > onhov_element_center) {
                        onhovered_element.style.borderTop = '';
                        onhovered_element.style.borderBottom = '3px solid lightgreen';
                    }
                } else {
                    onhovered_element.style.borderTop = '';
                    onhovered_element.style.borderBottom = '';
                }
            }
        }
    });

    // Add the dragging / scrolling feature to the workspace / playground, if it exists
    if (const_playground_cont != null && const_playground != null) {
        const_playground_cont.addEventListener(event, function(m_event) {
            // If middle mouse button is pressed and the user doesn't grab anything
            if (onpressed == true && onpressed_element == null && mouse_button_pressed == 1) {
                selfCMS_moveElementToPos(m_event, const_playground, true);
            }
        });
    }
    
});

// Function to create elements and append them to the playground
// Load in 'classes.js' dynamically
async function selfCMS_createElement(btn) {
    try {
        const module = await import('./classes.js');

        if (const_playground != null) {
            var temp_element_class = new module.selfCMS_element(btn.getAttribute('element-type'));
            var temp_element_object = temp_element_class.getElement();

            if (temp_element_object == null) {
                console.log("ERROR: There was no object found. Getting an element is hard bruh");
                return;
            } else {
                const_playground.appendChild(temp_element_object);
            }
        }
    } catch (error) {
        console.log(error.message);
    }
}
//#endregion

// UI-Element: Trash bin
if (const_trash_bin != null) {
    ['mouseenter', 'touchstart'].forEach(function(event) {
        const_trash_bin.addEventListener(event, function() {
            if (onpressed == true && onpressed_element != null) {
                onhovered_element = this;
            }
        });
    });
}

if (const_zoom_in != null && const_zoom_out != null) {
    ['mousedown', 'touchstart'].forEach(function(event) {
        const_zoom_in.addEventListener(event, function() {
            if ( (onpressed == false && onpressed_element == null) && mouse_button_pressed == 0) {
                const_playground.style.scale = Number(const_playground.style.scale) + Number(.1);
            }
        });

        const_zoom_out.addEventListener(event, function() {
            if ( (onpressed == false && onpressed_element == null) && mouse_button_pressed == 0) {
                const_playground.style.scale = const_playground.style.scale - .1;
            }
        });
    });
}

// Function which enables to convert everything on the workspace / playground and show a preview
function selfCMS_showPreview() {
    if (const_playground != null && const_preview != null) {
        const_preview.innerHTML = "";

        selfCMS_createPreview(const_playground, const_preview);
    }
}

function selfCMS_createPreview(from, to) {
    if (from != null && to != null) {
        for (var i = 0; i < from.childNodes.length; i++) {
            var temp_child_node = from.childNodes[i];
            var temp_element_type = temp_child_node.getAttribute('element-type');
            var temp_create_element = document.createElement(temp_element_type);
            temp_create_element.innerHTML = temp_element_type;

            var temp_child_node_elcontel = temp_child_node.getElementsByClassName('element-contel')[0];
            if (temp_child_node_elcontel != null) {
                selfCMS_createPreview(temp_child_node_elcontel, temp_create_element);
            }

            to.appendChild(temp_create_element);
        }
    } else return;
}