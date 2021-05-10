// Declare constants (mostly static objects like the workspace and the header objects)
const const_workspace = document.getElementById('workspace');

const const_workspace_details = document.getElementById('workspace-details');
const const_workspace_sidebar = document.getElementById('workspace-sidebar');
const const_workspace_sidebar_content = document.getElementById('sidebar-content-cont');
const const_dim_workspace = document.getElementById('dim-workspace');

const const_workspace_details_buttons = const_workspace_details.querySelectorAll('li.connect button');

var workspace_sidebar_content_elements = const_workspace_sidebar_content.querySelectorAll('div.grid-element');

var mb_pressed = false;
var onpressed_element = null;
var workspace_sidebar_toggle = false;

['mousedown', 'touchstart'].forEach(function(event) {
    // Buttons which toggle the sidebar
    for (let i = 0; i < const_workspace_details_buttons.length; i++) {
        const_workspace_details_buttons[i].addEventListener(event, wct_toggleSidebar);
    }

    // Create-Element panels
    for (let i = 0; i < workspace_sidebar_content_elements.length; i++) {
        workspace_sidebar_content_elements[i].addEventListener(event, function() {
            wct_createElement(this.dataset.elementType);
        });
    }
});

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

function wct_createElement(element_type) {
    var element_container = document.createElement('div');
    element_container.classList.add('workspace-element-container');
    element_container.setAttribute('data-element-type', element_type);
    element_container.innerHTML = element_type;

    ['mousedown', 'touchstart'].forEach(function(event) {
        element_container.addEventListener(event, function() {
            onpressed_element = this;
        })
    });

    // Append finished product to the workspace
    const_workspace.appendChild(element_container);
}

['mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function(event) {
    window.addEventListener(event, wct_dragAndDrop)
});

function wct_dragAndDrop() {
    mb_pressed = !mb_pressed;

    if (mb_pressed == false) {
        onpressed_element = null;
    }
}