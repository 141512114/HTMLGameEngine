// Basically global variables
var mb_pressed = false, mb_pressed_num = 0;
var onpressed_element = null;
var workspace_sidebar_toggle = false;

// Wait until everything is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Declare constants (mostly static objects like the workspace and the header objects)
    const const_workspace_container = document.getElementById('workspace-container');
    const const_workspace = document.getElementById('workspace');

    const const_workspace_details = document.getElementById('workspace-details');
    const const_workspace_sidebar = document.getElementById('workspace-sidebar');
    const const_workspace_sidebar_content = document.getElementById('sidebar-content-cont');
    const const_dim_workspace = document.getElementById('dim-workspace');

    const const_workspace_details_buttons = const_workspace_details.querySelectorAll('li.connect button');

    var workspace_sidebar_content_elements = const_workspace_sidebar_content.querySelectorAll('div.grid-element');

    // Buttons which toggle the sidebar
    if (const_workspace_details_buttons != null) {
        for (let i = 0; i < const_workspace_details_buttons.length; i++) {
            const_workspace_details_buttons[i].addEventListener('mousedown', wct_toggleSidebar);
        }
    }

    // Create-An-Element panels
    if (workspace_sidebar_content_elements != null) {
        for (let i = 0; i < workspace_sidebar_content_elements.length; i++) {
            workspace_sidebar_content_elements[i].addEventListener('mousedown', function() {
                wct_createElement(this.dataset.elementType);
            });
        }
    }

    function wct_toggleSidebar() {
        if (const_workspace_sidebar != null && const_dim_workspace != null) {
            workspace_sidebar_toggle = !workspace_sidebar_toggle;

            if (workspace_sidebar_toggle == false) {
                const_workspace_sidebar.classList.add('closed');
                const_dim_workspace.classList.add('hidden');
            } else {
                const_workspace_sidebar.classList.remove('closed');
                const_dim_workspace.classList.remove('hidden');
            }
        }
    }

    // Window interactions
    ['mousedown', 'mouseup'].forEach(function(event) {
        window.addEventListener(event, function(m_event) {
            wct_dragAndDrop(m_event);
        })
    });

    window.addEventListener('mousemove', function(m_event) {
        if (mb_pressed == true && onpressed_element != null) {
            wct_moveElement(m_event, onpressed_element);
        }
    });

    function wct_dragAndDrop(m_event) {
        mb_pressed = !mb_pressed;
        mb_pressed_num = m_event.button;

        if (const_workspace_container != null) {
            // Mouse button was released
            if (mb_pressed == false) {
                const_workspace_container.style.cursor = "";
        
                // If the user carried an element on the cursor, append it back to the workspace
                if (onpressed_element != null && const_workspace != null) {
                    const_workspace.appendChild(onpressed_element);
                    onpressed_element.classList.remove('grabbed');
                    onpressed_element.style.top = '';
                    onpressed_element.style.left = '';
                }

                // Reset variables to "zero" (just remove all references)
                onpressed_element = null;
            } else {
                // If the user presses the left mouse button
                if (mb_pressed_num == 0) {
                    const_workspace_container.style.cursor = "grabbing";

                    if (onpressed_element != null) {
                        onpressed_element.classList.add('grabbed');
                    }
                }
            }
        }
    }

    function wct_moveElement(m_event, move_element) {
        if (const_workspace_container != null && m_event != null) {
            // If the user is currently grabbing something
            if (move_element != null && mb_pressed == true) {
                move_element.style.top = (m_event.clientY + 3) + "px";
                move_element.style.left = (m_event.clientX - (move_element.offsetWidth / 2) ) + "px";
                const_workspace_container.appendChild(move_element); // <-- pivot element
            }
        }
    }

    async function wct_createElement(element_type) {
        // Import 'classes.js' dynamically
        try {
            const module = await import('./classes.js');

            // Create and append finished product to the workspace
            if (const_workspace != null) {
                var element_container = new module.wct_elementClass(element_type);
                const_workspace.appendChild(element_container.getElement());
            }
        } catch (error) {
            console.log(error.message);
        }
    }
});