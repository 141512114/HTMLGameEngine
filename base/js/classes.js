const const_array_container = ["div", "section"];

export class selfCMS_element {
    constructor(type) {
        // Clone the template node, edit it to fit the element and add actions to it
        const create_element = this.createElement(type);

        // If the user presses down on the element
        ['mousedown', 'touchstart'].forEach(function(event) {
            create_element.addEventListener(event, function(m_event) {
                if (onpressed == false && onpressed_element == null) {
                    // Abort the normal "hitbox" if the element is a container and currently contains atleast one element
                    if (const_array_container.find(element => element == type) && this.getElementsByClassName('element-contel')[0].childElementCount > 0) {
                        return;
                    } else {
                        // Store the element inside the remote variable (onpressed_element), move it to a pivot container and set it's position to be the cursors position
                        onpressed_element = this;
                        this.style.pointerEvents = 'none';
                        const_playground_cont.appendChild(onpressed_element);

                        selfCMS_moveElementToPos(m_event);
                    }
                }
            })

            if (const_array_container.find(element => element == type)) {
                create_element.getElementsByClassName('element-title-cont')[0].addEventListener(event, function(m_event) {
                    // Store the element inside the remote variable (onpressed_element), move it to a pivot container and set it's position to be the cursors position
                    onpressed_element = this.parentNode;
                    const_playground_cont.appendChild(onpressed_element);
    
                    selfCMS_moveElementToPos(m_event);
                });
            }
        });

        // If the user enters the elements boundaries with his cursor
        ['mouseenter', 'touchstart'].forEach(function(event) {
            create_element.addEventListener(event, function() {
                if (onpressed == true && (onpressed_element != null && onpressed_element != this) ) {
                    onhovered_element = this;
                }
            })

            if (const_array_container.find(element => element == type)) {
                create_element.getElementsByClassName('element-contel')[0].addEventListener(event, function() {
                    if (onpressed == true && (onpressed_element != null && onpressed_element != this) ) {
                        onhovered_container = this;
                        onhovered_element = null;
                    }
                });
            }
        });

        // If the user leaves the elements boundaries with his cursor
        ['mouseleave', 'touchend', 'touchcancel'].forEach(function(event) {
            create_element.addEventListener(event, function() {
                if (onhovered_element == this || (onhovered_container == null || onhovered_container != this.parentNode) ) {
                    onhovered_element = null;

                    this.style.borderTop = '';
                    this.style.borderBottom = '';
                }
            })

            if (const_array_container.find(element => element == type)) {
                create_element.getElementsByClassName('element-contel')[0].addEventListener(event, function() {
                    if (onhovered_container == this) {
                        if (this.parentNode.parentNode.classList.contains('element-contel') == false) {
                            onhovered_container = null;
                        } else {
                            onhovered_container = this.parentNode.parentNode;
                        }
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