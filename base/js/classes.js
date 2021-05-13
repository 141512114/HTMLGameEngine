const const_container_types = ['div', 'section'];

export class wct_elementClass {
    constructor(element_type) {
        const apd_element = this.createElement(element_type);

        apd_element.addEventListener('mousedown', function(m_event) {
            // If the user presses the left mouse button
            if (m_event.button == 0) {
                onpressed_element = this;
            }
        });

        this.fin_element = apd_element;
    }

    createElement(element_type) {
        var element_container = document.createElement('div');
        element_container.classList.add('workspace-element-container', 'grabbable');
        element_container.setAttribute('data-element-type', element_type);

        // Get <template>, clone it and extract it's content to use it in the "element-container"
        const const_preset_workspace_element_container_content = document.querySelector('#preset-workspace-element-container-content');
        let clone_preset_workspace_element_container = const_preset_workspace_element_container_content.cloneNode(true);
        let temp_title_text = clone_preset_workspace_element_container.content.querySelectorAll("div.title-container")[0].getElementsByTagName('h2')[0];
        temp_title_text.innerHTML = element_type.charAt(0).toUpperCase() + element_type.slice(1);

        element_container.appendChild(clone_preset_workspace_element_container.content);

        switch (element_type) {
            case 'div':
            case 'section':
                // Create container where elements can be dropped into
                var container_element = document.createElement('div');
                container_element.classList.add('element-container');

                // Create "Add"-button which allows the user to directly add a new element to a container (visible only once)
                var element_add_icon = document.createElement('div');
                element_add_icon.classList.add('element-add-icon');
                element_add_icon.innerHTML = '<i class="fas fa-plus"></i>';

                container_element.appendChild(element_add_icon);
                element_container.appendChild(container_element);
                break;

            default:
                break;
        }

        return element_container;
    }

    getElement() {
        return this.fin_element;
    }
}