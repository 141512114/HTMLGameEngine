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
        element_container.innerHTML = element_type;

        return element_container;
    }

    getElement() {
        return this.fin_element;
    }
}