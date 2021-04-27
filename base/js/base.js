// Declare constants (mostly static objects like the playground and the header objects)
const const_preview = document.getElementById('preview');

const const_action_list = document.getElementById('actionlist');

const const_playground_cont = document.getElementById('playground-container');
const const_playground = document.getElementById('playground');

var onpressed = false, onpressed_element = null, onhovered_container = null, onhovered_element = null;
var temp_element_y = 0;

function selfCMS_moveElementToPos(m_event) {
    if (onpressed_element != null && const_action_list != null) {
        let origin_x = m_event.clientX - const_action_list.offsetWidth;
        onpressed_element.style.left = (origin_x - onpressed_element.offsetWidth/2)+"px";
        onpressed_element.style.top = (m_event.clientY + 2)+"px";
    }
}

// If the user is pressing (or releasing) any mouse button inside the viewport
['mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function(event) {
    window.addEventListener(event, function(m_event) {
        onpressed = !onpressed;

        if (const_playground_cont != null && const_playground != null) {
            // Releasing the mouse button
            if (onpressed == false) {
                const_playground_cont.style.cursor = "";

                // If the user releases any mouse button (not pressing any mouse button), the element will be re-appended to the playground
                if (onpressed_element != null) {
                    if (onhovered_container == null) {
                        const_playground.appendChild(onpressed_element);
                    } else {
                        // Check if the user is currently hovering over an element
                        if (onhovered_element != null) {
                            // Make sure it's inside a container
                            if (onhovered_element.parentNode == onhovered_container) {
                                // Place the holding element either before or after the currently element hovered on
                                // Depending on whether the mouse y value is lower or higher than the element's y value
                                if (m_event.clientY <= temp_element_y) {
                                    onhovered_container.insertBefore(onpressed_element, onhovered_element);
                                } else if (m_event.clientY > temp_element_y) {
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

                    onpressed_element.style.pointerEvents = 'all';
                }

                // Reset every variable connected with mouse actions
                onpressed_element = null;
                onhovered_container = null;
            } else if (onpressed == true && onpressed_element != null) {
                const_playground_cont.style.cursor = "grabbing";
            }
        }
    })
});
// If the user is moving his cursor inside the viewport
['mousemove', 'touchmove'].forEach(function(event) {
    window.addEventListener(event, function(m_event) {
        // If the user is pressing any mouse button and an element is attached to the cursor, move / update the element
        if (onpressed == true && onpressed_element != null) {
            selfCMS_moveElementToPos(m_event);

            if (onhovered_element != null) {
                if ( (onhovered_element != onhovered_container && onhovered_element != onpressed_element) && onhovered_element.parentNode == onhovered_container) {
                    temp_element_y = onhovered_element.getBoundingClientRect().top + onhovered_element.getBoundingClientRect().height/2;

                    if (m_event.clientY <= temp_element_y) {
                        onhovered_element.style.borderTop = '3px solid lightgreen';
                        onhovered_element.style.borderBottom = '';
                    } else if (m_event.clientY > temp_element_y) {
                        onhovered_element.style.borderTop = '';
                        onhovered_element.style.borderBottom = '3px solid lightgreen';
                    }
                } else {
                    onhovered_element.style.borderTop = '';
                    onhovered_element.style.borderBottom = '';
                }
            }
        } else {
            if (onhovered_element != null) {
                onhovered_element.style.borderTop = '';
                onhovered_element.style.borderBottom = '';
            }
        }
    })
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