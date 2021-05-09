// Declare constants (mostly static objects like the workspace and the header objects)
const const_workspace_details = document.getElementById('workspace-details');
const const_workspace_sidebar = document.getElementById('workspace-sidebar');
const const_dim_workspace = document.getElementById('dim-workspace');

const const_workspace_details_buttons = const_workspace_details.querySelectorAll('li.connect button');

var workspace_sidebar_toggle = false;

['mousedown', 'touchstart'].forEach(function(event) {
    for (var i = 0; i < const_workspace_details_buttons.length; i++) {
        const_workspace_details_buttons[i].addEventListener(event, selfCMS_toggleSidebar);
    }
});

function selfCMS_toggleSidebar() {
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