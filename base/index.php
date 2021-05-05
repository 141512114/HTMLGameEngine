<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <link type="image/vnd.microsoft.icon" rel="shortcut icon" sizes="16x16" href="./favicon.ico" />

        <title>SelfCMS by Nolan</title>

        <link rel="stylesheet" href="base.min.css" type="text/css" />
        <script src="https://kit.fontawesome.com/f11db09261.js" crossorigin="anonymous"></script>
    </head>
    
    <body>
        <section id="main">
            <div id="workspace-container">
                <div id="workspace"></div>
                <div id="inner-workspace-ui">
                    <div class="zoom-tool">
                        <button id="zoom-in"><i class="fas fa-plus"></i></button><button id="zoom-out"><i class="fas fa-minus"></i></button>
                    </div>
                    <button id="trash-bin"><i class="far fa-trash-alt"></i></button>
                </div>
            </div>

            <div id="workspace-actions">
                <ul class="vertical-list">
                    <li><button><i class="far fa-circle"></i></button>
                    </li><li><button><i class="fas fa-pen"></i></button>
                    </li>
                </ul>
            </div>
        </section>
    </body>
</html>