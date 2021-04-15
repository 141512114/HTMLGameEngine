<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" initial-scale="1" />

        <title>SelfCMS by Nolan</title>

        <link rel="stylesheet" href="base.min.css" type="text/css" />
    </head>
    
    <body>
        <template id="preset-element">
            <div class="element-container">
                <h3 class="element-title">None</h3>
            </div>
        </template>

        <section id="main">
            <div id="actionlist" class="main-div">
                <ul class="header-main-ul">
                    <li class="header-main-li">Account
                    </li><li class="header-main-li">Settings
                    </li><li class="header-main-li log-out">Log out
                    </li>
                </ul>
            </div>

            <div id="playground-container" class="main-div">
                <div id="playground"></div>
            </div>

            <div id="elementlist" class="main-div">
                <ul class="header-main-ul-creator">
                    <li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="p">P</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="a">A</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="div">Div</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" element-type="section">Section</button>
                    </li>
                </ul>
            </div>
        </section>

        <script type="text/javascript">
            // Declare constants (mostly static objects like the playground and the header objects)
            const temp_playground_cont = document.getElementById('playground-container');
            const temp_playground = document.getElementById('playground');

            const temp_preset_element = document.getElementById('preset-element');

            var onpressed = false, onpressed_element = null;

            function moveElementToPos(m_event) {
                let origin_x = m_event.clientX - document.getElementById('actionlist').offsetWidth;
                onpressed_element.style.left = (origin_x - onpressed_element.offsetWidth/2)+"px";
                onpressed_element.style.top = (m_event.clientY - 25)+"px";
            }

            class selfCMS_element {
                constructor(title) {
                    if (temp_preset_element != null) {
                        // Clone the template node, edit it to fit the element and add actions to it
                        this.clone_preset_element = temp_preset_element.content.cloneNode(true);
                        var clone_preset_element_cont = this.clone_preset_element.querySelectorAll('.element-container')[0];

                        clone_preset_element_cont.getElementsByClassName('element-title')[0].innerHTML = title;

                        // If the user presses down on the element
                        ['mousedown', 'touchstart'].forEach(function(event) {
                            clone_preset_element_cont.addEventListener(event, function(m_event) {
                                // Store the element inside the remote variable (onpressed_element), move it to a pivot container and set it's position to be the cursors position
                                onpressed_element = this;
                                temp_playground_cont.appendChild(this);

                                moveElementToPos(m_event);
                            }, false)
                        });
                        // If the user leaves the elements boundaries with his cursor
                        ['mouseleave', 'mouseout', 'touchend', 'touchcancel'].forEach(function(event) {
                            clone_preset_element_cont.addEventListener(event, function() {
                                // If the cursor left the element and the user isn't holding down anymore, remove the elements reference from the remote variable
                                if (!onpressed) {
                                    onpressed_element = null;
                                }
                            }, false)
                        });
                    }
                }

                getElement() {
                    return this.clone_preset_element;
                }
            }

            // If the user is pressing (or releasing) any mouse button inside the viewport
            ['mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function(event) {
                window.addEventListener(event, function() {
                    onpressed = !onpressed;
                    // If the user releases any mouse button (not pressing any mouse button), the element will be re-appended to the playground
                    if (onpressed == false && onpressed_element != null) {
                        temp_playground.appendChild(onpressed_element);
                    }
                    console.log("Pressed: " + onpressed);
                }, false)
            });
            // If the user is moving his cursor inside the viewport
            ['mousemove', 'touchmove'].forEach(function(event) {
                window.addEventListener(event, function(m_event) {
                    // If the user is pressing any mouse button and an element is attached to the cursor, move / update the element
                    if (onpressed && onpressed_element != null) {
                        moveElementToPos(m_event);
                    }
                })
            });

            // Function to create elements and append them to the playground
            function selfCMS_createElement(btn) {
                if (temp_playground != null) {
                    var temp_element_class = new selfCMS_element(title = btn.getAttribute('element-type'));
                    var temp_element_object = temp_element_class.getElement();

                    if (temp_element_object == null) {
                        console.log("ERROR: There was no object found. Getting an element is hard bruh");
                        return;
                    } else {
                        temp_playground.appendChild(temp_element_object);
                    }
                }
            }
        </script>
    </body>
</html>