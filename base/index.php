<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" initial-scale="1" />

        <title>SelfCMS by Nolan</title>

        <link rel="stylesheet" href="base.min.css" />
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

            <div id="playground" class="main-div"></div>

            <div id="elementlist" class="main-div">
                <ul class="header-main-ul-creator">
                    <li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" elementType="p">P</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" elementType="a">A</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" elementType="div">Div</button>
                    </li><li class="header-main-li-element"><button onclick="selfCMS_createElement(this)" elementType="section">Section</button>
                    </li>
                </ul>
            </div>
        </section>

        <script type="text/javascript">
            class selfCMS_element {
                constructor(title) {
                    var temp_preset_element = document.getElementById('preset-element');

                    if (temp_preset_element != null) {
                        this.clone_preset_element = temp_preset_element.content.cloneNode(true);
                        this.clone_preset_element_cont = this.clone_preset_element.querySelectorAll('.element-container')[0];

                        this.clone_preset_element_cont.getElementsByClassName('element-title')[0].innerHTML = title;
                    }
                }

                getElement() {
                    if (this.clone_preset_element == null) {
                        return null;
                    } else {
                        return this.clone_preset_element;
                    }
                }
            }

            function selfCMS_createElement(btn) {
                var temp_playground = document.getElementById('playground');

                if (temp_playground != null) {
                    temp_element_class = new selfCMS_element(title = btn.getAttribute('elementType'));
                    temp_element_object = temp_element_class.getElement();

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