const const_array_container = ["div", "section"];

export class selfCMS_element {
    constructor(type) {
        // Clone the template node, edit it to fit the element and add actions to it
        const create_element = this.createElement(type);

        // If the user presses down on the element
        ['mousedown', 'touchstart'].forEach(function(event) {
            create_element.addEventListener(event, function(m_event) {
                // If the left mouse button is pressed and the user currently doesn't hold anything
                if (onpressed == false && onpressed_element == null && m_event.button == 0) {
                    // Store the element inside the remote variable (onpressed_element), move it to a pivot container and set it's position to be the cursors position
                    onpressed_element = this;
                    onhovered_element = null;

                    this.style.borderTop = '';
                    this.style.borderBottom = '';
                    this.style.pointerEvents = 'none';
                    this.style.scale = const_playground.style.scale;

                    const_playground_cont.appendChild(onpressed_element);

                    selfCMS_moveElementToPos(m_event, onpressed_element, false);
                }
            });
        });

        // If the user enters the elements boundaries with his cursor
        ['mouseenter', 'touchstart'].forEach(function(event) {
            create_element.addEventListener(event, function() {
                if (onpressed == true && (onpressed_element != null && onpressed_element != this) ) {
                    onhovered_element = this;
                }
            });

            if (const_array_container.find(element => element == type)) {
                create_element.getElementsByClassName('element-contel')[0].addEventListener(event, function() {
                    if (onpressed == true && (onpressed_element != null && onpressed_element != this.parentNode) ) {
                        if (onhovered_container != null) {
                            onhovered_container.style.borderColor = 'black';
                        }
                        
                        onhovered_container = this;
                        onhovered_container.style.borderColor = 'white';

                        this.parentNode.style.borderTop = '';
                        this.parentNode.style.borderBottom = '';
                    }
                });
            }
        });

        // If the user leaves the elements boundaries with his cursor
        ['mouseleave', 'touchend', 'touchcancel'].forEach(function(event) {
            create_element.addEventListener(event, function() {
                this.style.borderTop = '';
                this.style.borderBottom = '';

                if (onhovered_element == this && (onhovered_container == null || onhovered_container != this.parentNode) ) {
                    onhovered_element = null;
                }
            });

            if (const_array_container.find(element => element == type)) {
                create_element.getElementsByClassName('element-contel')[0].addEventListener(event, function() {
                    if (onhovered_container == this) {
                        var temp_parent_container = this.parentNode.parentNode;
                        if (temp_parent_container.classList.contains('element-contel') == false) {
                            onhovered_container = null;
                        } else {
                            onhovered_container = temp_parent_container;
                            onhovered_container.style.borderColor = 'white';

                            onhovered_element.style.borderTop = '';
                            onhovered_element.style.borderBottom = '';
                            
                            onhovered_element = this.parentNode;
                        }

                        this.style.borderColor = 'black';
                    }
                });
            }
        });

        // Save the created element into a variable, which is available across the whole class
        this.final_element = create_element;
    }

    createElement(type) {
        // Create the div which holds the whole element, defines it's class and functions
        var element_cont = document.createElement('div');
        element_cont.classList.add('element-container', type + '-element', 'grabbable');
        element_cont.setAttribute('element-type', type);

        // Handle different element types and what content they require
        switch (type) {
            case 'div':
            case 'section':
                // Create a little title thing, just to make clear what type an element has
                var element_title_cont = document.createElement('div');
                element_title_cont.classList.add('element-title-cont');
                var element_title = document.createElement('h3');
                element_title.classList.add('element-title');
                element_title.innerHTML = type;
                element_title_cont.appendChild(element_title);
                element_cont.appendChild(element_title_cont);

                // A div which holds other elements
                var element_contel = document.createElement('div');
                element_contel.classList.add('element-contel');
                element_cont.appendChild(element_contel);
                break;

            default:
                // Create a little title thing, just to make clear what type an element has
                var element_title = document.createElement('h3');
                element_title.classList.add('element-title');
                element_title.innerHTML = type;
                element_cont.appendChild(element_title);
                break;
        }

        // Return the result, the created element
        return element_cont;
    }

    getElement() {
        // This function is meant to return the finalized element to the public (to the user, basically)
        return this.final_element;
    }
}